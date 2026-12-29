import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { NonEmptyString255, NonNegativeInteger } from "../shared/schema.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  createCatalogItemSnapshot,
  createItemIdFromSnapshot,
  createStandaloneItemSnapshot,
  rateCatalogItemSellsAtOnBill,
} from "./item-utils.ts"

describe("Evolu item identity helpers", () => {
  const coffee = {
    catalogItemId: createIdFromString<"CatalogItem">("catalog-1"),
    name: NonEmptyString255("Coffee"),
    description: null,
    currency: "CZK" as const,
    unitAmount: NonNegativeInteger(5900),
    unit: null,
    taxRateId: null,
    businessActivityId: null,
  }

  test("creates stable item ids from canonical snapshot values", () => {
    expect(createItemIdFromSnapshot(coffee)).toBe(
      createItemIdFromSnapshot({ ...coffee })
    )
    expect(
      createItemIdFromSnapshot({
        ...coffee,
        unitAmount: NonNegativeInteger(6900),
      })
    ).not.toBe(createItemIdFromSnapshot(coffee))
  })

  test("an item without a unit keeps the id it had before units existed", () => {
    expect(createItemIdFromSnapshot(coffee)).toBe("Ont7LgXD5oCg7axRgGU8AQ")
    expect(
      createItemIdFromSnapshot({ ...coffee, unit: NonEmptyString255("KGM") })
    ).not.toBe(createItemIdFromSnapshot(coffee))
  })

  test("changing the tax rate produces a different item id", () => {
    expect(
      createItemIdFromSnapshot({
        ...coffee,
        taxRateId: createIdFromString<"TaxRate">("tax-rate-1") as TaxRateId,
      })
    ).not.toBe(createItemIdFromSnapshot(coffee))
  })
})

describe("a sale freezes the business activity (catalog/0017)", () => {
  const coffee = {
    catalogItemId: createIdFromString<"CatalogItem">("catalog-1"),
    name: NonEmptyString255("Coffee"),
    description: null,
    currency: "CZK" as const,
    unitAmount: NonNegativeInteger(5900),
    unit: null,
    taxRateId: null,
    businessActivityId: null,
  }
  const shop = createIdFromString<"BusinessActivity">("shop")

  test("keeps the id every snapshot of the default activity had before", () => {
    // Pinned from the code before the column existed: an open bill's line
    // must not split in two when the app updates.
    expect(createItemIdFromSnapshot(coffee)).toBe("Ont7LgXD5oCg7axRgGU8AQ")
  })

  test("another activity gives another id", () => {
    expect(
      createItemIdFromSnapshot({ ...coffee, businessActivityId: shop })
    ).not.toBe(createItemIdFromSnapshot(coffee))
  })

  test("copies the catalog item's activity into the snapshot", () => {
    const snapshot = createCatalogItemSnapshot({
      id: coffee.catalogItemId,
      deviceId: null,
      categoryId: null,
      name: coffee.name,
      description: null,
      internalName: null,
      internalDescription: null,
      sku: null,
      currency: "CZK",
      unitAmount: coffee.unitAmount,
      unit: null,
      unitQuantity: null,
      customPrice: null,
      customUnitQuantity: null,
      customName: null,
      sortOrder: NonNegativeInteger(0),
      scanCode: null,
      taxRateId: null,
      libraryProductId: null,
      businessActivityId: shop,
      keypadSortOrder: null,
      favoriteSortOrder: null,
    })

    expect(snapshot.businessActivityId).toBe(shop)
    expect(snapshot.id).toBe(
      createItemIdFromSnapshot({ ...coffee, businessActivityId: shop })
    )
  })

  test("a snapshot with no catalog item is the default's", () => {
    const { businessActivityId: _, ...tip } = coffee
    const snapshot = createStandaloneItemSnapshot({
      ...tip,
      catalogItemId: null,
    })

    expect(snapshot.businessActivityId).toBeNull()
  })
})

describe("rateCatalogItemSellsAtOnBill", () => {
  const cake = createIdFromString<"CatalogItem">("cake")
  const espresso = createIdFromString<"CatalogItem">("espresso")
  const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId

  test("finds the rate a line of the same catalog item already carries", () => {
    expect(
      rateCatalogItemSellsAtOnBill(
        [
          { catalogItemId: espresso, taxRateId: null },
          { catalogItemId: cake, taxRateId: null },
          { catalogItemId: cake, taxRateId: reduced },
        ],
        cake
      )
    ).toBe(reduced)
  })

  test("finds none on an empty bill or where only another item carries a rate", () => {
    expect(rateCatalogItemSellsAtOnBill([], cake)).toBeNull()
    expect(
      rateCatalogItemSellsAtOnBill(
        [{ catalogItemId: espresso, taxRateId: reduced }],
        cake
      )
    ).toBeNull()
  })
})
