import {
  createOwnerSecret,
  createRandomBytes,
  createSharedOwner,
  testCreateRun,
} from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createEvoluTest } from "../../testing/evolu.ts"
import { DateStringSchema, NonEmptyString255 } from "../shared/schema.ts"
import {
  deleteOpeningHoursException,
  deleteOpeningHoursSeason,
  saveOpeningHours,
  saveOpeningHoursException,
  saveOpeningHoursSeason,
} from "./opening-hours-actions.ts"
import { deriveOpeningHoursOwner } from "./opening-hours-owner.ts"
import {
  openingHoursExceptionsQuery,
  openingHoursOwnerVersionQuery,
  openingHoursQuery,
  openingHoursSeasonsQuery,
} from "./opening-hours-queries.ts"
import { closedWeek } from "./opening-hours-types.ts"
import { decodeOpeningHours } from "./opening-hours-utils.ts"

const date = (value: string) => DateStringSchema.parse(value)

describe("opening hours actions", () => {
  test("write every table under the opening hours owner, never the app owner", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveOpeningHoursOwner(evolu.appOwner)

    await run.ok(
      saveOpeningHours({
        owner,
        week: closedWeek,
        publicHolidaysCountry: "CZ",
      })
    )
    const seasonId = await run.ok(
      saveOpeningHoursSeason({
        owner,
        name: NonEmptyString255("Summer"),
        validFrom: date("2026-06-01"),
        validTo: date("2026-08-31"),
        week: closedWeek,
      })
    )
    const exceptionId = await run.ok(
      saveOpeningHoursException({
        owner,
        dateFrom: date("2026-08-01"),
        dateTo: date("2026-08-14"),
        intervals: [],
        note: null,
      })
    )

    expect(await evolu.loadQuery(openingHoursQuery(owner.id))).toMatchObject([
      { ownerId: owner.id, publicHolidaysCountry: "CZ" },
    ])
    expect(
      await evolu.loadQuery(openingHoursSeasonsQuery(owner.id))
    ).toMatchObject([{ id: seasonId, ownerId: owner.id, name: "Summer" }])
    expect(
      await evolu.loadQuery(openingHoursExceptionsQuery(owner.id))
    ).toMatchObject([{ id: exceptionId, ownerId: owner.id }])

    const appOwnerId = evolu.appOwner.id
    expect(await evolu.loadQuery(openingHoursQuery(appOwnerId))).toEqual([])
    expect(await evolu.loadQuery(openingHoursSeasonsQuery(appOwnerId))).toEqual(
      []
    )
    expect(
      await evolu.loadQuery(openingHoursExceptionsQuery(appOwnerId))
    ).toEqual([])
  }, 15_000)

  test("rewrite a season or an exception by its id", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveOpeningHoursOwner(evolu.appOwner)

    const id = await run.ok(
      saveOpeningHoursException({
        owner,
        dateFrom: date("2026-08-01"),
        dateTo: date("2026-08-14"),
        intervals: [],
        note: null,
      })
    )
    await run.ok(
      saveOpeningHoursException({
        owner,
        id,
        dateFrom: date("2026-08-03"),
        dateTo: date("2026-08-14"),
        intervals: [],
        note: NonEmptyString255("Leave"),
      })
    )

    const data = decodeOpeningHours({
      openingHours: [],
      seasons: [],
      exceptions: await evolu.loadQuery(openingHoursExceptionsQuery(owner.id)),
    })
    expect(data.exceptions).toEqual([
      {
        id,
        dateFrom: "2026-08-03",
        dateTo: "2026-08-14",
        intervals: [],
        note: "Leave",
      },
    ])
  }, 15_000)

  test("delete tombstones a season and an exception", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveOpeningHoursOwner(evolu.appOwner)

    const seasonId = await run.ok(
      saveOpeningHoursSeason({
        owner,
        name: null,
        validFrom: date("2026-06-01"),
        validTo: date("2026-08-31"),
        week: closedWeek,
      })
    )
    const exceptionId = await run.ok(
      saveOpeningHoursException({
        owner,
        dateFrom: date("2026-08-01"),
        dateTo: date("2026-08-01"),
        intervals: [],
        note: null,
      })
    )

    await run.ok(deleteOpeningHoursSeason({ owner, id: seasonId }))
    await run.ok(deleteOpeningHoursException({ owner, id: exceptionId }))

    expect(await evolu.loadQuery(openingHoursSeasonsQuery(owner.id))).toEqual(
      []
    )
    expect(
      await evolu.loadQuery(openingHoursExceptionsQuery(owner.id))
    ).toEqual([])
  }, 15_000)
})

describe("openingHoursOwnerVersionQuery", () => {
  test("is the owner's latest change over the three tables, a deletion included", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveOpeningHoursOwner(evolu.appOwner)
    const version = async (ownerId = owner.id) =>
      (await evolu.loadQuery(openingHoursOwnerVersionQuery(ownerId)))[0]
        ?.version
    const later = () => new Promise((resolve) => setTimeout(resolve, 5))

    expect(await version()).toBeNull()

    await run.ok(
      saveOpeningHours({ owner, week: closedWeek, publicHolidaysCountry: null })
    )
    const saved = await version()
    expect(saved).toMatch(/^\d{4}-\d{2}-\d{2}T/u)

    await later()
    const seasonId = await run.ok(
      saveOpeningHoursSeason({
        owner,
        name: null,
        validFrom: date("2026-06-01"),
        validTo: date("2026-08-31"),
        week: closedWeek,
      })
    )
    const added = await version()
    expect(String(added) > String(saved)).toBe(true)

    await later()
    await run.ok(deleteOpeningHoursSeason({ owner, id: seasonId }))
    const deleted = await version()
    expect(String(deleted) > String(added)).toBe(true)

    // Another owner's rows move only its own version.
    const other = createSharedOwner(
      createOwnerSecret({ randomBytes: createRandomBytes() })
    )
    await later()
    await run.ok(
      saveOpeningHours({
        owner: other,
        week: closedWeek,
        publicHolidaysCountry: null,
      })
    )
    expect(await version()).toBe(deleted)
    expect(String(await version(other.id)) > String(deleted)).toBe(true)
    expect(await version(evolu.appOwner.id)).toBeNull()
  }, 15_000)
})
