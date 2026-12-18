import { Integer, NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { paykyBrand } from "./brand.ts"
import { catalogItemPrice } from "./catalog-item-price.ts"
import { createTranslate } from "./i18n/translate.ts"

const t = createTranslate("cs", paykyBrand)
const gravel = {
  unitAmount: Integer(52_000),
  currency: "CZK",
  unit: NonEmptyString255("TNE"),
} as const
const price = (item: Parameters<typeof catalogItemPrice>[0]) =>
  catalogItemPrice(item, t, ({ value }) => `${value / 100} Kč`)

describe("catalogItemPrice", () => {
  test("names the unit the price is for, pieces left out", () => {
    expect(price(gravel)).toBe("520 Kč / t")
    expect(price({ ...gravel, unit: null })).toBe("520 Kč")
  })

  test("shows a unit of a newer version by its code", () => {
    expect(price({ ...gravel, unit: NonEmptyString255("GRM") })).toBe(
      "520 Kč / GRM"
    )
  })

  test("says the price is set at the sale where there is none", () => {
    expect(price({ ...gravel, unitAmount: null })).toBe("Cena při prodeji")
  })
})
