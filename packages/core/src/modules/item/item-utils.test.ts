import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { NonEmptyString255, NonNegativeInteger } from "../shared/schema.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  createItemIdFromSnapshot,
  rateCatalogItemSellsAtOnBill,
} from "./item-utils.ts"

describe("Evolu item identity helpers", () => {
  test("creates stable item ids from canonical snapshot values", () => {
    const snapshot = {
      catalogItemId: createIdFromString<"CatalogItem">("catalog-1"),
      name: NonEmptyString255("Coffee"),
      description: null,
      currency: "CZK" as const,
      unitAmount: NonNegativeInteger(5900),
      taxRateId: null,
    }

    expect(createItemIdFromSnapshot(snapshot)).toBe(
      createItemIdFromSnapshot({ ...snapshot })
    )
    expect(
      createItemIdFromSnapshot({
        ...snapshot,
        unitAmount: NonNegativeInteger(6900),
      })
    ).not.toBe(createItemIdFromSnapshot(snapshot))
  })

  test("changing the tax rate produces a different item id", () => {
    const snapshot = {
      catalogItemId: createIdFromString<"CatalogItem">("catalog-1"),
      name: NonEmptyString255("Coffee"),
      description: null,
      currency: "CZK" as const,
      unitAmount: NonNegativeInteger(5900),
      taxRateId: createIdFromString<"TaxRate">("tax-rate-1") as TaxRateId,
    }

    expect(createItemIdFromSnapshot({ ...snapshot, taxRateId: null })).not.toBe(
      createItemIdFromSnapshot(snapshot)
    )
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
