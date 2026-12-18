import { sqliteTrue, testCreateRun } from "@evolu/common"
import { describe, expect, test, vi } from "vitest"

import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import { createQuery } from "../../evolu/schema.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { createAreaAtEnd } from "../area/area-actions.ts"
import { numberTableNames } from "../area/area-plan-utils.ts"
import { cancelBill, createBillAtEnd } from "../bill/bill-actions.ts"
import { createRandomBillId } from "../bill/bill-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
} from "../shared/schema.ts"
import {
  createTable,
  createTableAtEnd,
  deleteTable,
  listTables,
  reorderTables,
  updateTable,
  updateTables,
} from "./table-actions.ts"
import { tableByIdQuery, tablesPageQuery } from "./table-queries.ts"
import type { TableId } from "./table-types.ts"

const tableRecordByIdQuery = (id: TableId) =>
  createQuery((db) =>
    db
      .selectFrom("table")
      .select(["id", "deviceId", "name", "sortOrder", "isDeleted"])
      .where("id", "=", id)
  )

describe("table actions", () => {
  test("creates, updates, and soft deletes a table through real Evolu", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.ok(
      createTable({
        deviceId: null,
        name: NonEmptyString255("Main room"),
        seatCount: PositiveInteger(4),
        code: NonEmptyString255("ABCD1234"),
        sortOrder: NonNegativeInteger(10),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(tableRecordByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          name: "Main room",
          sortOrder: 10,
          isDeleted: null,
        },
      ])

    expect(
      await run.ok(
        updateTable({
          id,
          name: NonEmptyString255("Patio"),
          sortOrder: NonNegativeInteger(20),
        })
      )
    ).toBe(id)

    await expect
      .poll(() => evolu.loadQuery(tableRecordByIdQuery(id)))
      .toMatchObject([
        {
          id,
          name: "Patio",
          sortOrder: 20,
          isDeleted: null,
        },
      ])

    expect(
      await run.ok(
        updateTable({
          id,
          name: undefined,
          sortOrder: undefined,
        })
      )
    ).toBe(id)

    await expect
      .poll(() => evolu.loadQuery(tableRecordByIdQuery(id)))
      .toMatchObject([
        {
          id,
          name: "Patio",
          sortOrder: 20,
          isDeleted: null,
        },
      ])

    expect(await run.orThrow(deleteTable(id))).toBe(id)

    await expect
      .poll(() => evolu.loadQuery(tableRecordByIdQuery(id)))
      .toMatchObject([
        {
          id,
          name: "Patio",
          sortOrder: 20,
          isDeleted: sqliteTrue,
        },
      ])
    expect(await evolu.loadQuery(tableByIdQuery(id))).toEqual([])
  }, 15_000)

  test("refuses to delete a table while an open bill sits on it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)

    const tableId = await run.ok(
      createTable({
        deviceId: null,
        name: NonEmptyString255("Terrace"),
        seatCount: PositiveInteger(2),
        code: NonEmptyString255("TERRACE1"),
        sortOrder: NonNegativeInteger(10),
      })
    )
    const billId = await run.ok(
      createBillAtEnd({
        id: createRandomBillId(),
        deviceId: null,
        label: null,
        tableId,
        currency: "CZK",
      })
    )

    // The POS floor view renders non-deleted tables plus the bills with no
    // table at all, so deleting an occupied table would leave this bill with
    // no tile to reach it from.
    await expect(run(deleteTable(tableId))).resolves.toEqual({
      ok: false,
      error: { type: "TableHasOpenBills", id: tableId, openBillCount: 1 },
    })

    await run.orThrow(cancelBill(billId))

    await expect(run(deleteTable(tableId))).resolves.toEqual({
      ok: true,
      value: tableId,
    })
  }, 15_000)

  test("lists only active complete tables ordered by sort order", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const secondId = await run.ok(
      createTable({
        deviceId: null,
        name: NonEmptyString255("Second"),
        seatCount: PositiveInteger(2),
        code: NonEmptyString255("SECOND01"),
        sortOrder: NonNegativeInteger(20),
      })
    )
    const firstId = await run.ok(
      createTable({
        deviceId: null,
        name: NonEmptyString255("First"),
        seatCount: PositiveInteger(2),
        code: NonEmptyString255("FIRST001"),
        sortOrder: NonNegativeInteger(10),
      })
    )
    const deletedId = await run.ok(
      createTable({
        deviceId: null,
        name: NonEmptyString255("Deleted"),
        seatCount: PositiveInteger(2),
        code: NonEmptyString255("DELETED1"),
        sortOrder: NonNegativeInteger(5),
      })
    )
    await run.orThrow(deleteTable(deletedId))

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        {
          id: firstId,
          name: "First",
          sortOrder: 10,
          isDeleted: null,
        },
        {
          id: secondId,
          name: "Second",
          sortOrder: 20,
          isDeleted: null,
        },
      ])
  }, 15_000)

  test("appends tables with an increasing sortOrder and a generated code", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const firstId = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("First"),
        seatCount: PositiveInteger(2),
      })
    )
    const secondId = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("Second"),
        seatCount: PositiveInteger(4),
      })
    )

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        { id: firstId, sortOrder: 0 },
        { id: secondId, sortOrder: 1 },
      ])

    const [first, second] = await run.ok(listTables())
    expect(first?.code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/)
    expect(second?.code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/)
    expect(first?.code).not.toBe(second?.code)
  }, 15_000)

  test("places, renames and reorders several tables, each batch at once", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const areaId = await run.ok(
      createAreaAtEnd({ name: NonEmptyString255("Sál") })
    )
    const [a, b, c] = [
      await run.ok(
        createTableAtEnd({
          deviceId: null,
          name: NonEmptyString255("A"),
          seatCount: null,
          shape: "rect",
        })
      ),
      await run.ok(
        createTableAtEnd({
          deviceId: null,
          name: NonEmptyString255("B"),
          seatCount: null,
        })
      ),
      await run.ok(
        createTableAtEnd({
          deviceId: null,
          name: NonEmptyString255("C"),
          seatCount: null,
        })
      ),
    ]

    // One batch is one mutation completion: every row a call writes is
    // handed the same `onComplete`, and no call writes another's rows.
    const updateSpy = vi.spyOn(evolu, "update")
    const batchOf = async (write: () => Promise<unknown>) => {
      updateSpy.mockClear()
      await write()
      const calls = updateSpy.mock.calls
      return {
        rows: calls.length,
        batches: new Set(calls.map((call) => call[2]?.onComplete)).size,
      }
    }

    expect(
      await batchOf(() =>
        run.ok(
          updateTables([
            {
              id: a,
              areaId,
              planX: NonNegativeInteger(1),
              planY: NonNegativeInteger(2),
              planW: PositiveInteger(2),
              planH: PositiveInteger(6),
            },
            {
              id: c,
              areaId,
              planX: NonNegativeInteger(5),
              planY: NonNegativeInteger(2),
            },
          ])
        )
      )
    ).toEqual({ rows: 2, batches: 1 })
    expect(
      await batchOf(() =>
        run.ok(
          updateTables(
            numberTableNames({ ids: [c, a], prefix: "Stůl ", start: 1 })
          )
        )
      )
    ).toEqual({ rows: 2, batches: 1 })
    expect(await batchOf(() => run.ok(reorderTables([c, a, b])))).toEqual({
      rows: 3,
      batches: 1,
    })
    // Nothing to write is no batch, and resolves.
    expect(await batchOf(() => run.ok(updateTables([])))).toEqual({
      rows: 0,
      batches: 0,
    })
    updateSpy.mockRestore()

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        { id: c, name: "Stůl 1", areaId, shape: null, planX: 5, planY: 2 },
        {
          id: a,
          name: "Stůl 2",
          areaId,
          shape: "rect",
          planX: 1,
          planY: 2,
          planW: 2,
          planH: 6,
        },
        { id: b, name: "B", areaId: null, planX: null, planY: null },
      ])
  }, 15_000)

  test("moving a table to another area drops its place, and a new shape its size", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const hall = await run.ok(
      createAreaAtEnd({ name: NonEmptyString255("Sál") })
    )
    const terrace = await run.ok(
      createAreaAtEnd({ name: NonEmptyString255("Terasa") })
    )
    const id = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("Stůl 1"),
        seatCount: PositiveInteger(6),
        areaId: hall,
        shape: "rect",
        planX: NonNegativeInteger(1),
        planY: NonNegativeInteger(2),
        planW: PositiveInteger(6),
        planH: PositiveInteger(2),
      })
    )

    await run.ok(updateTable({ id, areaId: terrace }))
    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        {
          id,
          areaId: terrace,
          planX: null,
          planY: null,
          shape: "rect",
          planW: 6,
          planH: 2,
        },
      ])

    await run.ok(
      updateTables([
        { id, planX: NonNegativeInteger(3), planY: NonNegativeInteger(4) },
      ])
    )
    await run.ok(updateTables([{ id, shape: "round" }]))
    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        {
          id,
          areaId: terrace,
          planX: 3,
          planY: 4,
          shape: "round",
          planW: null,
          planH: null,
        },
      ])
  }, 15_000)

  test("creates and lists a table without seats, and clears a seat count", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const barId = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("Bar"),
        seatCount: null,
      })
    )
    const patioId = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("Patio"),
        seatCount: PositiveInteger(4),
      })
    )

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        { id: barId, name: "Bar", seatCount: null },
        { id: patioId, name: "Patio", seatCount: 4 },
      ])

    await run.ok(updateTable({ id: patioId, seatCount: null }))

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        { id: barId, seatCount: null },
        { id: patioId, seatCount: null },
      ])
    expect(
      await evolu.loadQuery(tablesPageQuery({ search: "", limit: 10 }))
    ).toHaveLength(2)
    expect(await evolu.loadQuery(tableByIdQuery(barId))).toMatchObject([
      { id: barId, seatCount: null },
    ])
  }, 15_000)
})
