import { describe, expect, test } from "vitest"

import { NonNegativeInteger } from "../shared/schema.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import { favoriteItems } from "./favorite-item-utils.ts"

const item = (id: string, favorite: number | null, sortOrder = 0) => ({
  id: id as CatalogItemId,
  sortOrder: NonNegativeInteger(sortOrder),
  favoriteSortOrder: favorite === null ? null : NonNegativeInteger(favorite),
})

const ids = (items: ReadonlyArray<ReturnType<typeof item>>) =>
  favoriteItems(items).map(({ id }) => id)

describe("favorite items (catalog/0023)", () => {
  test("are the items with a place, in their own order and not the catalog's", () => {
    expect(ids([item("a", 2, 0), item("b", null, 1), item("c", 0, 2)])).toEqual(
      ["c", "a"]
    )
  })

  test("two items given one place show in the same order on every device", () => {
    const tied = [item("b", 1, 5), item("a", 1, 5), item("z", 1, 4)]
    expect(ids(tied)).toEqual(["z", "a", "b"])
    expect(ids(tied.toReversed())).toEqual(["z", "a", "b"])
  })
})
