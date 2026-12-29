import { testCreateRun } from "@evolu/common"
import { describe, expect, test, vi } from "vitest"

import type { EvoluOwnerDep } from "../../deps.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  type FiatCurrency,
  Integer,
  NonEmptyString255,
} from "../shared/schema.ts"
import {
  createCatalogItemAtEnd,
  deleteCatalogItem,
} from "./catalog-item-actions.ts"
import {
  catalogItemByIdQuery,
  catalogItemsQuery,
} from "./catalog-item-queries.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import { orderFavoriteItems, setItemFavorite } from "./favorite-item-actions.ts"
import { favoriteItems } from "./favorite-item-utils.ts"

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const run = testCreateRun(
    evoluTestDeps(evolu) satisfies EvoluDep & EvoluOwnerDep
  )
  return {
    evolu,
    run,
    item: (name: string, currency: FiatCurrency = "CZK") =>
      run.orThrow(
        createCatalogItemAtEnd({
          name: NonEmptyString255(name),
          currency,
          unitAmount: Integer(5900),
        })
      ),
    mark: (id: CatalogItemId, favorite = true) =>
      run.ok(setItemFavorite({ id, favorite })),
    /** Each favorite's name and place, in their order. */
    favorites: async () =>
      favoriteItems(await evolu.loadQuery(catalogItemsQuery)).map(
        ({ name, favoriteSortOrder }) => [name, favoriteSortOrder]
      ),
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("favorite items (catalog/0023)", () => {
  test("a new favorite goes after the last one of any currency, and one marked again keeps its place", async () => {
    await using till = await setUp()
    const coffee = await till.item("Coffee")
    const beer = await till.item("Beer", "EUR")
    const tea = await till.item("Tea")

    await till.mark(tea)
    await till.mark(beer)
    await till.mark(coffee)
    await till.mark(tea)

    expect(await till.favorites()).toEqual([
      ["Tea", 0],
      ["Beer", 1],
      ["Coffee", 2],
    ])
  }, 15_000)

  test("an item taken off or deleted is no favorite, and the others stay in place", async () => {
    await using till = await setUp()
    const coffee = await till.item("Coffee")
    const beer = await till.item("Beer")
    const tea = await till.item("Tea")
    for (const id of [coffee, beer, tea]) await till.mark(id)

    await till.mark(coffee, false)
    await till.run.ok(deleteCatalogItem(tea))

    expect(await till.favorites()).toEqual([["Beer", 1]])
    await expect(
      till.evolu.loadQuery(catalogItemByIdQuery(coffee))
    ).resolves.toMatchObject([{ name: "Coffee", favoriteSortOrder: null }])
  }, 15_000)

  test("a new order writes only the places that change, and an unchanged one nothing", async () => {
    await using till = await setUp()
    const coffee = await till.item("Coffee")
    const beer = await till.item("Beer")
    const tea = await till.item("Tea")
    for (const id of [coffee, beer, tea]) await till.mark(id)

    const update = vi.spyOn(till.evolu, "update")
    await till.run.ok(orderFavoriteItems([]))
    await till.run.ok(orderFavoriteItems([coffee, beer, tea]))
    expect(update).not.toHaveBeenCalled()

    await till.run.ok(orderFavoriteItems([coffee, tea, beer]))
    expect(update.mock.calls.map(([, values]) => values.id)).toEqual([
      tea,
      beer,
    ])
    expect(await till.favorites()).toEqual([
      ["Coffee", 0],
      ["Tea", 1],
      ["Beer", 2],
    ])
  }, 15_000)

  test("a new order leaves alone the favorites it does not name and never brings one back", async () => {
    await using till = await setUp()
    const coffee = await till.item("Coffee")
    const beer = await till.item("Beer", "EUR")
    const tea = await till.item("Tea")
    const cake = await till.item("Cake")
    for (const id of [coffee, beer, tea, cake]) await till.mark(id)
    await till.mark(cake, false)

    await till.run.ok(orderFavoriteItems([cake, tea, coffee]))

    const czech = (await till.favorites()).filter(([name]) => name !== "Beer")
    expect(czech).toEqual([
      ["Tea", 0],
      ["Coffee", 1],
    ])
    await expect(
      till.evolu.loadQuery(catalogItemByIdQuery(beer))
    ).resolves.toMatchObject([{ favoriteSortOrder: 1 }])
  }, 15_000)
})
