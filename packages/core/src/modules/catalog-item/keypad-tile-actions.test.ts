import { type Run, sqliteTrue, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { EvoluOwnerDep } from "../../deps.ts"
import { offerDocuments } from "../../testing/documents.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import { createTaxRate } from "../tax-rate/tax-rate-actions.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import { deleteCatalogItem } from "./catalog-item-actions.ts"
import {
  catalogItemByIdQuery,
  catalogItemRowIdsQuery,
  catalogItemsQuery,
  keypadTileItemsQuery,
} from "./catalog-item-queries.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import {
  addKeypadTile,
  deleteKeypadTile,
  orderKeypadTiles,
  resetKeypadTiles,
  updateKeypadTile,
} from "./keypad-tile-actions.ts"
import {
  type KeypadTileRef,
  keypadTileCatalogItemId,
} from "./keypad-tile-utils.ts"

const createRates = async (run: Run<EvoluDep & EvoluOwnerDep>) => ({
  standard: await run.ok(
    createTaxRate({
      name: NonEmptyString255("Standard"),
      rate: TaxRatePercentage(2100),
      isDefault: true,
    })
  ),
  reduced: await run.ok(
    createTaxRate({
      name: NonEmptyString255("Reduced"),
      rate: TaxRatePercentage(1200),
      isDefault: false,
    })
  ),
})

const tileNames = async (evolu: EvoluDep["evolu"]) =>
  (await evolu.loadQuery(keypadTileItemsQuery)).map(({ name }) => name)

const builtIn = (index: number): KeypadTileRef => ({ kind: "builtIn", index })
const catalogItem = (catalogItemId: CatalogItemId): KeypadTileRef => ({
  kind: "catalogItem",
  catalogItemId,
})

/** Copies a VAT payer's three built-in tiles, as any first edit does. */
const copyBuiltIns = (run: Run<EvoluDep & EvoluOwnerDep>) =>
  run.ok(orderKeypadTiles([0, 1, 2].map(builtIn)))

const newTile = (name: string) => ({
  name: NonEmptyString255(name),
  taxRateId: null,
  businessActivityId: null,
})

describe("keypad tiles (payment/0041)", () => {
  test("adds after the last tile, reorders in one batch, renames, deletes and resets", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    // A non-payer's keypad sells its one built-in tile, which the first
    // add copies, so the keypad keeps it beside the new tile.
    const coffee = await run.ok(addKeypadTile(newTile("Coffee")))
    const wine = await run.ok(addKeypadTile(newTile("Wine")))
    const goods = keypadTileCatalogItemId({
      name: "Zboží a služby",
      taxRateId: null,
    })
    expect(await tileNames(evolu)).toEqual(["Zboží a služby", "Coffee", "Wine"])
    await expect(
      evolu.loadQuery(catalogItemByIdQuery(coffee))
    ).resolves.toMatchObject([
      {
        unitAmount: null,
        customPrice: sqliteTrue,
        currency: "CZK",
        taxRateId: null,
        keypadSortOrder: 1,
      },
    ])

    await run.ok(
      orderKeypadTiles([
        catalogItem(wine),
        catalogItem(coffee),
        catalogItem(goods),
      ])
    )
    expect(await tileNames(evolu)).toEqual(["Wine", "Coffee", "Zboží a služby"])

    await run.ok(
      updateKeypadTile(catalogItem(coffee), {
        name: NonEmptyString255("Espresso"),
      })
    )
    await run.ok(deleteKeypadTile(catalogItem(goods)))
    expect(await tileNames(evolu)).toEqual(["Wine", "Espresso"])
    await expect(
      evolu.loadQuery(catalogItemRowIdsQuery([goods]))
    ).resolves.toEqual([{ id: goods, isDeleted: sqliteTrue }])

    await run.ok(resetKeypadTiles())
    expect(await tileNames(evolu)).toEqual([])
    await expect(
      evolu.loadQuery(catalogItemByIdQuery(coffee))
    ).resolves.toMatchObject([{ name: "Espresso", keypadSortOrder: null }])
  }, 15_000)

  test("the first edit copies a VAT payer's built-in tiles into unpriced items with their rates, then applies itself", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    await offerDocuments(run, { vatPayer: true })
    const { standard, reduced } = await createRates(run)

    await run.ok(
      updateKeypadTile(builtIn(1), { name: NonEmptyString255("Limonády") })
    )

    await expect(evolu.loadQuery(keypadTileItemsQuery)).resolves.toMatchObject(
      [
        {
          id: keypadTileCatalogItemId({ name: "Jídlo", taxRateId: reduced }),
          name: "Jídlo",
          taxRateId: reduced,
          keypadSortOrder: 0,
        },
        {
          id: keypadTileCatalogItemId({
            name: "Nealkoholické nápoje",
            taxRateId: reduced,
          }),
          name: "Limonády",
          taxRateId: reduced,
          keypadSortOrder: 1,
        },
        {
          id: keypadTileCatalogItemId({
            name: "Alkoholické nápoje",
            taxRateId: standard,
          }),
          name: "Alkoholické nápoje",
          taxRateId: standard,
          keypadSortOrder: 2,
        },
      ].map((tile) => ({
        ...tile,
        unitAmount: null,
        customPrice: sqliteTrue,
        currency: "CZK",
        businessActivityId: null,
      }))
    )
  }, 15_000)

  test("deleting a built-in tile keeps the others as custom tiles", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    await offerDocuments(run, { vatPayer: true })
    await createRates(run)

    await run.ok(deleteKeypadTile(builtIn(1)))

    expect(await tileNames(evolu)).toEqual(["Jídlo", "Alkoholické nápoje"])
  }, 15_000)

  test("a non-payer's first edit copies its one tile without a rate", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    await offerDocuments(run, { vatPayer: false })
    await createRates(run)

    await run.ok(orderKeypadTiles([builtIn(0)]))

    await expect(evolu.loadQuery(keypadTileItemsQuery)).resolves.toMatchObject([
      { name: "Zboží a služby", taxRateId: null, keypadSortOrder: 0 },
    ])
  }, 15_000)

  test("copying again puts a live copy back and copies a deleted one anew", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    await offerDocuments(run, { vatPayer: true })
    const { reduced } = await createRates(run)
    const [food, drinks] = await copyBuiltIns(run)
    if (food === undefined || drinks === undefined) throw new Error("no tiles")
    await run.ok(resetKeypadTiles())
    await run.ok(deleteCatalogItem(drinks))

    const ids = await copyBuiltIns(run)

    expect(ids[0]).toBe(food)
    expect(ids[1]).not.toBe(drinks)
    await expect(evolu.loadQuery(keypadTileItemsQuery)).resolves.toMatchObject([
      { id: food, name: "Jídlo", keypadSortOrder: 0 },
      {
        id: ids[1],
        name: "Nealkoholické nápoje",
        taxRateId: reduced,
        keypadSortOrder: 1,
      },
      { name: "Alkoholické nápoje", keypadSortOrder: 2 },
    ])
    expect(
      (await evolu.loadQuery(keypadTileItemsQuery)).map(
        ({ sortOrder }) => sortOrder
      )
    ).toEqual([0, 3, 2])
  }, 15_000)

  test("copying again reuses the copy of a deleted tile instead of making another", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(
      evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
    )
    await offerDocuments(run, { vatPayer: true })
    await createRates(run)
    const [, drinks] = await copyBuiltIns(run)
    if (drinks === undefined) throw new Error("no tiles")
    await run.ok(resetKeypadTiles())
    await run.ok(deleteCatalogItem(drinks))
    const [, copy] = await copyBuiltIns(run)
    await run.ok(resetKeypadTiles())

    const [, again] = await copyBuiltIns(run)

    expect(again).toBe(copy)
    expect(
      (await evolu.loadQuery(catalogItemsQuery)).filter(
        ({ name }) => name === "Nealkoholické nápoje"
      )
    ).toHaveLength(1)
  }, 15_000)
})
