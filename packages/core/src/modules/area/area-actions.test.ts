import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { EvoluOwnerDep } from "../../deps.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
} from "../shared/schema.ts"
import {
  createTableAtEnd,
  listTables,
  updateTables,
} from "../table/table-actions.ts"
import { tablesByAreaIdQuery } from "../table/table-queries.ts"
import {
  createAreaAtEnd,
  createAreaElement,
  deleteArea,
  deleteAreaElement,
  reorderAreas,
  updateArea,
  updateAreaElement,
} from "./area-actions.ts"
import { checkAreaPlan } from "./area-plan-utils.ts"
import { areaByIdQuery, areaElementsQuery, areasQuery } from "./area-queries.ts"

describe("area actions", () => {
  test("appends areas with a 20 × 14 room, updates and reorders them", async () => {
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
      createAreaAtEnd({
        name: NonEmptyString255("Terasa"),
        planWidth: PositiveInteger(12),
        planHeight: PositiveInteger(8),
      })
    )
    const bar = await run.ok(
      createAreaAtEnd({ name: NonEmptyString255("Bar") })
    )

    await expect
      .poll(() => evolu.loadQuery(areasQuery))
      .toMatchObject([
        { id: hall, name: "Sál", sortOrder: 0, planWidth: 20, planHeight: 14 },
        { id: terrace, sortOrder: 1, planWidth: 12, planHeight: 8 },
        { id: bar, sortOrder: 2 },
      ])

    await run.ok(
      updateArea({
        id: terrace,
        name: NonEmptyString255("Zahrada"),
        planHeight: PositiveInteger(10),
      })
    )
    await run.ok(reorderAreas([bar, hall, terrace]))

    await expect
      .poll(() => evolu.loadQuery(areasQuery))
      .toMatchObject([
        { id: bar, sortOrder: 0 },
        { id: hall, sortOrder: 1 },
        { id: terrace, name: "Zahrada", planWidth: 12, planHeight: 10 },
      ])
  }, 15_000)

  test("creates, updates and deletes the elements of an area's plan", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const areaId = await run.ok(
      createAreaAtEnd({ name: NonEmptyString255("Sál") })
    )
    const counter = await run.ok(
      createAreaElement({
        areaId,
        kind: "zone",
        label: NonEmptyString255("Bar"),
        planX: NonNegativeInteger(0),
        planY: NonNegativeInteger(0),
        planW: PositiveInteger(8),
        planH: PositiveInteger(2),
      })
    )
    const kitchen = await run.ok(
      createAreaElement({
        areaId,
        kind: "zone",
        planX: NonNegativeInteger(16),
        planY: NonNegativeInteger(10),
        planW: PositiveInteger(4),
        planH: PositiveInteger(4),
      })
    )

    await run.ok(
      updateAreaElement({
        id: counter,
        planX: NonNegativeInteger(2),
        label: null,
      })
    )
    await run.ok(deleteAreaElement(kitchen))

    await expect
      .poll(() => evolu.loadQuery(areaElementsQuery(areaId)))
      .toMatchObject([
        {
          id: counter,
          kind: "zone",
          label: null,
          planX: 2,
          planY: 0,
          planW: 8,
          planH: 2,
        },
      ])
  }, 15_000)

  test("deleting an area deletes its elements and keeps its tables, unassigned and unplaced", async () => {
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
    await run.ok(
      createAreaElement({
        areaId: hall,
        kind: "zone",
        planX: NonNegativeInteger(0),
        planY: NonNegativeInteger(0),
        planW: PositiveInteger(8),
        planH: PositiveInteger(2),
      })
    )
    const inHall = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("1"),
        seatCount: PositiveInteger(4),
        areaId: hall,
        shape: "round",
        planX: NonNegativeInteger(3),
        planY: NonNegativeInteger(4),
        planW: PositiveInteger(3),
        planH: PositiveInteger(3),
      })
    )
    const onTerrace = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("2"),
        seatCount: null,
        areaId: terrace,
        planX: NonNegativeInteger(1),
        planY: NonNegativeInteger(1),
      })
    )

    await run.ok(deleteArea(hall))

    await expect
      .poll(() => run.ok(listTables()))
      .toMatchObject([
        {
          id: inHall,
          areaId: null,
          planX: null,
          planY: null,
          shape: "round",
          planW: 3,
          planH: 3,
        },
        { id: onTerrace, areaId: terrace, planX: 1, planY: 1 },
      ])
    expect(await evolu.loadQuery(areaByIdQuery(hall))).toEqual([])
    expect(await evolu.loadQuery(areaElementsQuery(hall))).toEqual([])
    expect(await evolu.loadQuery(areasQuery)).toMatchObject([{ id: terrace }])
  }, 15_000)

  test("saves a plan its checks find fault with", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const areaId = await run.ok(
      createAreaAtEnd({
        name: NonEmptyString255("Bar"),
        planWidth: PositiveInteger(6),
        planHeight: PositiveInteger(6),
      })
    )
    const first = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("1"),
        seatCount: null,
      })
    )
    const second = await run.ok(
      createTableAtEnd({
        deviceId: null,
        name: NonEmptyString255("2"),
        seatCount: null,
      })
    )

    await run.ok(
      updateTables([
        {
          id: first,
          areaId,
          planX: NonNegativeInteger(0),
          planY: NonNegativeInteger(0),
        },
        {
          id: second,
          areaId,
          planX: NonNegativeInteger(2),
          planY: NonNegativeInteger(2),
        },
      ])
    )

    await expect
      .poll(() => evolu.loadQuery(tablesByAreaIdQuery(areaId)))
      .toMatchObject([
        { id: first, planX: 0, planY: 0 },
        { id: second, planX: 2, planY: 2 },
      ])
    const [area] = await evolu.loadQuery(areaByIdQuery(areaId))
    if (area === undefined) throw new Error("The area was not saved.")
    expect(
      checkAreaPlan({
        room: area,
        tables: await evolu.loadQuery(tablesByAreaIdQuery(areaId)),
        elements: [],
      })
    ).toEqual([{ type: "tablesOverlap", tableIds: [first, second] }])
  }, 15_000)
})
