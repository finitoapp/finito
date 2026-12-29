import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  PositiveNumber,
} from "../shared/schema.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import type { CatalogItemRow } from "./catalog-item.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import {
  asksForPrice,
  asksForQuantity,
  findCatalogItemsByScanCode,
  getStaffDisplayDescription,
  getStaffDisplayName,
  quantityPerTap,
  validateCatalogItemPricing,
  validateUnitQuantity,
} from "./catalog-item-utils.ts"

const makeItem = (
  overrides: Partial<CatalogItemRow> & Pick<CatalogItemRow, "id">
): CatalogItemRow => ({
  deviceId: null,
  categoryId: null,
  name: NonEmptyString255("Coffee"),
  description: null,
  internalName: null,
  internalDescription: null,
  sku: null,
  currency: "CZK",
  unitAmount: NonNegativeInteger(5900),
  unit: null,
  unitQuantity: null,
  customPrice: null,
  customUnitQuantity: null,
  customName: null,
  sortOrder: NonNegativeInteger(0),
  scanCode: null,
  taxRateId: null,
  libraryProductId: null,
  businessActivityId: null,
  keypadSortOrder: null,
  favoriteSortOrder: null,
  ...overrides,
})

describe("getStaffDisplayName", () => {
  test("prefers the internal name when set", () => {
    const item = makeItem({
      id: "cat-1" as CatalogItemId,
      name: NonEmptyString255("Coffee"),
      internalName: NonEmptyString255("COF-01"),
    })

    expect(getStaffDisplayName(item)).toBe("COF-01")
  })

  test("falls back to the public name when no internal name is set", () => {
    const item = makeItem({
      id: "cat-1" as CatalogItemId,
      name: NonEmptyString255("Coffee"),
      internalName: null,
    })

    expect(getStaffDisplayName(item)).toBe("Coffee")
  })
})

describe("getStaffDisplayDescription", () => {
  test("prefers the internal description when set", () => {
    const item = makeItem({
      id: "cat-1" as CatalogItemId,
      description: NonEmptyString255("Double espresso"),
      internalDescription: NonEmptyString255("Uses the cheap beans"),
    })

    expect(getStaffDisplayDescription(item)).toBe("Uses the cheap beans")
  })

  test("falls back to the public description when no internal description is set", () => {
    const item = makeItem({
      id: "cat-1" as CatalogItemId,
      description: NonEmptyString255("Double espresso"),
      internalDescription: null,
    })

    expect(getStaffDisplayDescription(item)).toBe("Double espresso")
  })

  test("returns null when neither description is set", () => {
    const item = makeItem({
      id: "cat-1" as CatalogItemId,
      description: null,
      internalDescription: null,
    })

    expect(getStaffDisplayDescription(item)).toBeNull()
  })
})

describe("findCatalogItemsByScanCode", () => {
  test("returns the single item matching the raw scanned value", () => {
    const coffee = makeItem({
      id: "cat-1" as CatalogItemId,
      name: NonEmptyString255("Coffee"),
      scanCode: NonEmptyString255("8594001234567"),
    })
    const tea = makeItem({
      id: "cat-2" as CatalogItemId,
      name: NonEmptyString255("Tea"),
      scanCode: NonEmptyString255("8594007654321"),
    })

    expect(findCatalogItemsByScanCode([coffee, tea], "8594001234567")).toEqual([
      coffee,
    ])
  })

  test("trims surrounding whitespace from the raw scanned value", () => {
    const coffee = makeItem({
      id: "cat-1" as CatalogItemId,
      scanCode: NonEmptyString255("8594001234567"),
    })

    expect(findCatalogItemsByScanCode([coffee], "  8594001234567\n")).toEqual([
      coffee,
    ])
  })

  test("returns an empty array when no item matches", () => {
    const coffee = makeItem({
      id: "cat-1" as CatalogItemId,
      scanCode: NonEmptyString255("8594001234567"),
    })

    expect(findCatalogItemsByScanCode([coffee], "unknown-code")).toEqual([])
  })

  test("returns an empty array for an empty raw value", () => {
    const coffee = makeItem({
      id: "cat-1" as CatalogItemId,
      scanCode: NonEmptyString255("8594001234567"),
    })

    expect(findCatalogItemsByScanCode([coffee], "   ")).toEqual([])
  })

  test("returns every item sharing a colliding scan code", () => {
    const coffee = makeItem({
      id: "cat-1" as CatalogItemId,
      name: NonEmptyString255("Coffee"),
      scanCode: NonEmptyString255("8594001234567"),
    })
    const cocoa = makeItem({
      id: "cat-2" as CatalogItemId,
      name: NonEmptyString255("Cocoa"),
      scanCode: NonEmptyString255("8594001234567"),
    })

    expect(
      findCatalogItemsByScanCode([coffee, cocoa], "8594001234567")
    ).toEqual([coffee, cocoa])
  })

  test("ignores items with no scan code assigned", () => {
    const coffee = makeItem({ id: "cat-1" as CatalogItemId, scanCode: null })

    expect(findCatalogItemsByScanCode([coffee], "")).toEqual([])
  })
})

describe("what the till asks for", () => {
  test.each([
    { unitAmount: 100, customPrice: null, customUnitQuantity: null, asks: [] },
    {
      unitAmount: 100,
      customPrice: null,
      customUnitQuantity: 1,
      asks: ["quantity"],
    },
    {
      unitAmount: 100,
      customPrice: 1,
      customUnitQuantity: null,
      asks: ["price"],
    },
    {
      unitAmount: 100,
      customPrice: 1,
      customUnitQuantity: 1,
      asks: ["price", "quantity"],
    },
    {
      unitAmount: null,
      customPrice: null,
      customUnitQuantity: null,
      asks: ["price"],
    },
    {
      unitAmount: null,
      customPrice: null,
      customUnitQuantity: 1,
      asks: ["price", "quantity"],
    },
    {
      unitAmount: null,
      customPrice: 1,
      customUnitQuantity: null,
      asks: ["price"],
    },
    {
      unitAmount: null,
      customPrice: 1,
      customUnitQuantity: 1,
      asks: ["price", "quantity"],
    },
  ] as const)(
    "price $unitAmount, customPrice $customPrice, customUnitQuantity $customUnitQuantity asks for $asks",
    ({ unitAmount, customPrice, customUnitQuantity, asks }) => {
      const asked = [
        ...(asksForPrice({
          unitAmount: unitAmount === null ? null : Integer(unitAmount),
          customPrice,
        })
          ? ["price"]
          : []),
        ...(asksForQuantity({ customUnitQuantity }) ? ["quantity"] : []),
      ]

      expect(asked).toEqual(asks)
    }
  )
})

describe("what one tap adds", () => {
  const cement = {
    unit: NonEmptyString255("KGM"),
    unitQuantity: PositiveNumber(25),
  }

  test("is the stored quantity, or 1 without one", () => {
    expect(quantityPerTap(cement)).toBe(25)
    expect(quantityPerTap({ ...cement, unitQuantity: null })).toBe(1)
  })

  test("is 1 when two devices merged into a quantity the unit cannot hold", () => {
    expect(
      quantityPerTap({ unit: null, unitQuantity: PositiveNumber(2.5) })
    ).toBe(1)
  })

  test("is refused when the unit cannot hold it", () => {
    const onePieceAndAHalf = { unit: null, unitQuantity: PositiveNumber(1.5) }

    expect(validateUnitQuantity(cement).ok).toBe(true)
    expect(validateUnitQuantity({ ...cement, unitQuantity: null }).ok).toBe(
      true
    )
    expect(validateUnitQuantity(onePieceAndAHalf)).toEqual({
      ok: false,
      error: { type: "UnitQuantityInvalid" },
    })
    expect(
      validateUnitQuantity({ ...cement, unitQuantity: PositiveNumber(1.2345) })
        .ok
    ).toBe(false)
  })
})

describe("validateCatalogItemPricing", () => {
  const taxRateId = createIdFromString<"TaxRate">("standard") as TaxRateId
  const pricing = (
    overrides: Partial<Parameters<typeof validateCatalogItemPricing>[0]>
  ) =>
    validateCatalogItemPricing({
      unitAmount: Integer(0),
      customPrice: null,
      taxRateId: null,
      vatPayer: true,
      asksForVatRates: false,
      originalUnitAmount: undefined,
      ...overrides,
    })

  test("refuses a priced item without a VAT rate on an account that asks for rates", () => {
    const asked = { unitAmount: Integer(5_900), asksForVatRates: true }

    expect(pricing(asked)).toEqual({
      ok: false,
      error: { type: "ItemWithoutTaxRate" },
    })
    expect(pricing({ ...asked, originalUnitAmount: Integer(4_900) }).ok).toBe(
      false
    )
    expect(pricing({ ...asked, taxRateId }).ok).toBe(true)
  })

  test("takes a discount without a VAT rate on an account that asks for rates", () => {
    expect(
      pricing({ unitAmount: Integer(-500), asksForVatRates: true }).ok
    ).toBe(true)
  })

  test("refuses a VAT payer's zero price without a VAT rate", () => {
    expect(pricing({})).toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })
    expect(pricing({ originalUnitAmount: Integer(5_900) }).ok).toBe(false)
  })

  test("takes a VAT payer's zero price with a VAT rate", () => {
    expect(pricing({ taxRateId }).ok).toBe(true)
  })

  test("takes a zero price without a VAT rate from an account that is not a VAT payer", () => {
    expect(pricing({ vatPayer: false }).ok).toBe(true)
  })

  test("still takes a VAT payer's positive price without a VAT rate", () => {
    expect(pricing({ unitAmount: Integer(5_900) }).ok).toBe(true)
  })

  test("takes a discount without a VAT rate", () => {
    expect(pricing({ unitAmount: Integer(-500) }).ok).toBe(true)
    expect(pricing({ unitAmount: Integer(-500), vatPayer: false }).ok).toBe(
      true
    )
  })

  test("refuses a discount with a VAT rate", () => {
    expect(pricing({ unitAmount: Integer(-500), taxRateId })).toEqual({
      ok: false,
      error: { type: "DiscountWithTaxRate" },
    })
    expect(
      pricing({
        unitAmount: Integer(-500),
        taxRateId,
        vatPayer: false,
        originalUnitAmount: Integer(-300),
      })
    ).toEqual({ ok: false, error: { type: "DiscountWithTaxRate" } })
  })

  test("refuses an update that moves the price across zero", () => {
    const signChange = {
      ok: false,
      error: { type: "CatalogItemPriceSignChange" },
    }
    // An item into a discount.
    expect(
      pricing({
        unitAmount: Integer(-500),
        originalUnitAmount: Integer(5_900),
      })
    ).toEqual(signChange)
    expect(
      pricing({ unitAmount: Integer(-500), originalUnitAmount: Integer(0) })
    ).toEqual(signChange)
    // A discount into an item, a free one included: zero is no discount.
    expect(
      pricing({
        unitAmount: Integer(5_900),
        taxRateId,
        originalUnitAmount: Integer(-500),
      })
    ).toEqual(signChange)
    expect(
      pricing({
        unitAmount: Integer(0),
        taxRateId,
        originalUnitAmount: Integer(-500),
      })
    ).toEqual(signChange)
  })

  test("takes no price only where the till asks for one", () => {
    expect(pricing({ unitAmount: null, customPrice: 1 }).ok).toBe(true)
    expect(pricing({ unitAmount: null })).toEqual({
      ok: false,
      error: { type: "ItemWithoutPrice" },
    })
  })

  test("keeps a discount's amount and an unpriced item's place above zero", () => {
    const signChange = {
      ok: false,
      error: { type: "CatalogItemPriceSignChange" },
    }

    expect(
      pricing({
        unitAmount: null,
        customPrice: 1,
        originalUnitAmount: Integer(-500),
      })
    ).toEqual(signChange)
    expect(
      pricing({ unitAmount: Integer(-500), originalUnitAmount: null })
    ).toEqual(signChange)
  })

  test("takes an update that keeps the sign", () => {
    expect(
      pricing({ unitAmount: Integer(-800), originalUnitAmount: Integer(-500) })
        .ok
    ).toBe(true)
    expect(
      pricing({
        unitAmount: Integer(0),
        taxRateId,
        originalUnitAmount: Integer(5_900),
      }).ok
    ).toBe(true)
  })
})
