import { describe, expect, test } from "vitest"
import {
  initialBillFilter,
  offersFavorites,
  shownBillFilter,
} from "./bill-filter.ts"

const favorites = {
  filter: "favorites",
  searching: false,
  favoriteCount: 2,
  canEdit: false,
} as const

describe("bill filter (navigation/0025)", () => {
  test("a bill opens on favorites once there is one, else on all", () => {
    expect(initialBillFilter(1)).toBe("favorites")
    expect(initialBillFilter(0)).toBe("all")
  })

  test("a search covers the whole catalog", () => {
    expect(shownBillFilter(favorites)).toBe("favorites")
    expect(shownBillFilter({ ...favorites, searching: true })).toBe("all")
    // A filter picked on purpose still narrows the search.
    expect(
      shownBillFilter({ ...favorites, filter: "inBill", searching: true })
    ).toBe("inBill")
  })

  test("with no favorite the chip is offered only to who can edit the catalog", () => {
    const none = { favoriteCount: 0, itemCount: 3 }
    expect(offersFavorites({ ...none, canEdit: true })).toBe(true)
    expect(offersFavorites({ ...none, canEdit: false })).toBe(false)
    expect(
      offersFavorites({ favoriteCount: 1, itemCount: 3, canEdit: false })
    ).toBe(true)
  })

  test("an empty catalog offers no favorites", () => {
    expect(
      offersFavorites({ favoriteCount: 0, itemCount: 0, canEdit: true })
    ).toBe(false)
  })

  test("once the last favorite is gone only who can pick another stays on favorites", () => {
    const none = { ...favorites, favoriteCount: 0 }
    expect(shownBillFilter({ ...none, canEdit: true })).toBe("favorites")
    expect(shownBillFilter(none)).toBe("all")
  })
})
