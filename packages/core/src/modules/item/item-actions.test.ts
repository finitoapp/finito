import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { EvoluOwnerDep } from "../../deps.ts"
import { createQuery } from "../../evolu/schema.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { CatalogItemRow } from "../catalog-item/catalog-item.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import type { Integer } from "../shared/schema.ts"
import type { ItemRow } from "./item.ts"
import { createOrReuseItemSnapshot } from "./item-actions.ts"
import {
  createCatalogItemSnapshot,
  createStandaloneItemSnapshot,
} from "./item-utils.ts"

const allItemsQuery = createQuery((db) => db.selectFrom("item").selectAll())

const itemByIdQuery = (id: ItemRow["id"]) =>
  createQuery((db) => db.selectFrom("item").selectAll().where("id", "=", id))

const coffeeSnapshot = (): ItemRow =>
  createStandaloneItemSnapshot({
    catalogItemId: null,
    name: "Coffee",
    description: null,
    currency: "CZK",
    unitAmount: 5900,
  } as Omit<ItemRow, "id">)

describe("item actions", () => {
  test("persists the snapshot and returns it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const snapshot = coffeeSnapshot()
    const returned = await run.ok(createOrReuseItemSnapshot(snapshot))

    expect(returned).toEqual(snapshot)
    await expect
      .poll(() => evolu.loadQuery(itemByIdQuery(snapshot.id)))
      .toMatchObject([
        {
          id: snapshot.id,
          catalogItemId: null,
          name: "Coffee",
          currency: "CZK",
          unitAmount: 5900,
        },
      ])
  }, 15_000)

  test("reuses the same row for an identical snapshot", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const snapshot = coffeeSnapshot()
    await run.ok(createOrReuseItemSnapshot(snapshot))
    await run.ok(createOrReuseItemSnapshot(snapshot))

    await expect
      .poll(async () => (await evolu.loadQuery(allItemsQuery)).length)
      .toBe(1)
  }, 15_000)

  test("derives a stable item snapshot from a catalog item", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const catalogItem = {
      id: "catalog-1",
      deviceId: null,
      name: "Tea",
      description: "Green",
      currency: "CZK",
      unitAmount: 4200,
      unit: null,
      sortOrder: 0,
      taxRateId: null,
      businessActivityId: null,
    } as CatalogItemRow & { unitAmount: Integer }

    const snapshot = createCatalogItemSnapshot(catalogItem)
    const returned = await run.ok(createOrReuseItemSnapshot(snapshot))

    expect(returned).toEqual(snapshot)
    expect(returned.catalogItemId).toBe(catalogItem.id)
    await expect
      .poll(() => evolu.loadQuery(itemByIdQuery(returned.id)))
      .toMatchObject([
        {
          id: returned.id,
          catalogItemId: "catalog-1",
          name: "Tea",
          description: "Green",
          unitAmount: 4200,
        },
      ])
  }, 15_000)
})
