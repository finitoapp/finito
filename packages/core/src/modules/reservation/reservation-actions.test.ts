import {
  idToIdBytes,
  kyselySql,
  ownerIdToOwnerIdBytes,
  testCreateRun,
} from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createQuery } from "../../evolu/schema.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import {
  NonEmptyString255,
  PositiveInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  deleteReservation,
  saveReservation,
  setReservationApproval,
  setReservationVisit,
} from "./reservation-actions.ts"
import { deriveReservationOwner } from "./reservation-owner.ts"
import {
  pendingReservationsQuery,
  reservationByIdQuery,
  reservationsBetweenQuery,
} from "./reservation-queries.ts"
import type { ReservationId } from "./reservation-types.ts"
import { decodeReservation } from "./reservation-utils.ts"

const name = NonEmptyString255
const at = (hour: number) => TimestampMs(Date.UTC(2026, 11, 1, hour))
const tableId = createRowId<"Table">()

const booking = {
  kind: "booking",
  tableId: null,
  startAt: at(18),
  endAt: at(20),
  name: name("Novák"),
  note: null,
  partySize: PositiveInteger(4),
  phone: name("+420 777 123 456"),
  email: null,
  source: "phone",
} as const

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const run = testCreateRun({ evolu })
  const owner = deriveReservationOwner(evolu.appOwner)
  const load = async (id: ReservationId) => {
    const [row] = await evolu.loadQuery(reservationByIdQuery(owner.id, id))
    return row === undefined ? undefined : decodeReservation(row)
  }
  /** The columns Evolu's history holds a write of for the row. */
  const writtenColumns = async (id: ReservationId) =>
    (
      await evolu.loadQuery(
        createQuery((db) =>
          db
            .selectFrom(
              kyselySql<{
                column: string
              }>`(select "column" from "evolu_history" where "ownerId" = ${ownerIdToOwnerIdBytes(owner.id)} and "id" = ${idToIdBytes(id)})`.as(
                "history"
              )
            )
            .select("history.column")
        )
      )
    ).map(({ column }) => column)
  /** The columns `action` writes on the row, sorted. */
  const columnsWrittenBy = async (
    id: ReservationId,
    action: () => Promise<unknown>
  ) => {
    const before = await writtenColumns(id)
    await action()
    const written = await writtenColumns(id)
    for (const column of before) written.splice(written.indexOf(column), 1)
    return written.sort()
  }
  return {
    evolu,
    run,
    owner,
    load,
    columnsWrittenBy,
    async [Symbol.asyncDispose]() {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("reservation actions", () => {
  test("write every row under the given owner, never the app owner", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t

    const id = await run.orThrow(saveReservation({ owner, ...booking }))
    await run.orThrow(
      saveReservation({
        owner,
        kind: "block",
        tableId,
        startAt: at(10),
        endAt: at(12),
        name: name("Wedding"),
        note: null,
      })
    )
    await run.ok(
      setReservationApproval({
        owner,
        id,
        approval: "pending",
        statusReason: null,
      })
    )
    await run.ok(setReservationVisit({ owner, id, visit: "seated" }))
    await run.ok(deleteReservation({ owner, id }))

    const rows = await evolu.loadQuery(
      createQuery((db) => db.selectFrom("reservation").select("ownerId"))
    )
    expect(rows.map(({ ownerId }) => ownerId)).toEqual([owner.id, owner.id])
    expect(
      await evolu.loadQuery(
        reservationsBetweenQuery(evolu.appOwner.id, at(0), at(24))
      )
    ).toEqual([])
  }, 15_000)

  test("a new booking starts approved and upcoming, a block with no booking columns", async () => {
    await using t = await setUp()
    const { run, owner, load } = t

    const bookingId = await run.orThrow(saveReservation({ owner, ...booking }))
    const blockId = await run.orThrow(
      saveReservation({
        owner,
        kind: "block",
        tableId,
        startAt: at(10),
        endAt: at(12),
        name: name("Wedding"),
        note: name("Long table"),
      })
    )

    expect(await load(bookingId)).toEqual({
      id: bookingId,
      ...booking,
      approval: "approved",
      visit: "upcoming",
      statusReason: null,
    })
    expect(await load(blockId)).toEqual({
      id: blockId,
      kind: "block",
      tableId,
      startAt: at(10),
      endAt: at(12),
      name: "Wedding",
      note: "Long table",
    })
  }, 15_000)

  test("a status change writes its own column only, and a save keeps both statuses", async () => {
    await using t = await setUp()
    const { run, owner, load, columnsWrittenBy } = t

    const id = await run.orThrow(saveReservation({ owner, ...booking }))

    expect(
      await columnsWrittenBy(id, () =>
        run.ok(setReservationVisit({ owner, id, visit: "seated" }))
      )
    ).toEqual(["updatedAt", "visit"])
    expect(
      await columnsWrittenBy(id, () =>
        run.ok(
          setReservationApproval({
            owner,
            id,
            approval: "canceled",
            statusReason: name("Ill"),
          })
        )
      )
    ).toEqual(["approval", "statusReason", "updatedAt"])
    expect(
      await columnsWrittenBy(id, () =>
        run.orThrow(
          saveReservation({
            owner,
            id,
            ...booking,
            partySize: PositiveInteger(6),
          })
        )
      )
    ).toEqual([
      "email",
      "endAt",
      "name",
      "note",
      "partySize",
      "phone",
      "source",
      "startAt",
      "tableId",
      "updatedAt",
    ])
    expect(await load(id)).toMatchObject({
      partySize: 6,
      approval: "canceled",
      visit: "seated",
      statusReason: "Ill",
    })
  }, 15_000)

  test("the queries read a time range, one row and the pending ones not over yet", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t

    const lunch = await run.orThrow(
      saveReservation({ owner, ...booking, startAt: at(11), endAt: at(13) })
    )
    const dinner = await run.orThrow(saveReservation({ owner, ...booking }))
    await run.ok(
      setReservationApproval({
        owner,
        id: lunch,
        approval: "pending",
        statusReason: null,
      })
    )
    await run.ok(
      setReservationApproval({
        owner,
        id: dinner,
        approval: "pending",
        statusReason: null,
      })
    )
    const ids = (rows: ReadonlyArray<{ readonly id: ReservationId }>) =>
      rows.map(({ id }) => id)

    // `[from, to)` overlaps: ends that touch stay out.
    expect(
      ids(
        await evolu.loadQuery(
          reservationsBetweenQuery(owner.id, at(13), at(18))
        )
      )
    ).toEqual([])
    expect(
      ids(
        await evolu.loadQuery(
          reservationsBetweenQuery(owner.id, at(12), at(19))
        )
      )
    ).toEqual([lunch, dinner])
    expect(
      ids(await evolu.loadQuery(pendingReservationsQuery(owner.id, at(13))))
    ).toEqual([dinner])
  }, 15_000)

  test("delete tombstones the row, which the queries leave out", async () => {
    await using t = await setUp()
    const { evolu, run, owner, load } = t

    const id = await run.orThrow(saveReservation({ owner, ...booking }))
    await run.ok(deleteReservation({ owner, id }))

    expect(await load(id)).toBeUndefined()
    expect(
      await evolu.loadQuery(reservationsBetweenQuery(owner.id, at(0), at(24)))
    ).toEqual([])
    expect(
      await evolu.loadQuery(
        createQuery((db) =>
          db
            .selectFrom("reservation")
            .select(["name", "isDeleted"])
            .where("id", "=", id)
        )
      )
    ).toEqual([{ name: "Novák", isDeleted: 1 }])
  }, 15_000)

  test("save takes an overlap, a party too large and an approved booking without a table, which only warn", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t

    await run.orThrow(saveReservation({ owner, ...booking, tableId }))
    await run.orThrow(
      saveReservation({
        owner,
        ...booking,
        tableId,
        partySize: PositiveInteger(40),
      })
    )
    await run.orThrow(saveReservation({ owner, ...booking }))

    expect(
      await evolu.loadQuery(reservationsBetweenQuery(owner.id, at(0), at(24)))
    ).toHaveLength(3)
  }, 15_000)

  test("save refuses a reservation that does not end after it starts", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t

    expect(
      await run(saveReservation({ owner, ...booking, endAt: booking.startAt }))
    ).toEqual({ ok: false, error: { type: "ReservationEndsBeforeStart" } })
    expect(
      await evolu.loadQuery(reservationsBetweenQuery(owner.id, at(0), at(24)))
    ).toEqual([])
  }, 15_000)
})
