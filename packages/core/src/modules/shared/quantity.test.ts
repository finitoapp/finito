import { describe, expect, test } from "vitest"
import { priceOfQuantity, quantityFitsUnit, roundQuantity } from "./quantity.ts"
import { Integer } from "./schema.ts"

describe("roundQuantity", () => {
  test.each([
    [1 - 0.7, 0.3],
    [0.1 + 0.2, 0.3],
    [0.3 - 0.3, 0],
    [2.35 + 1.8, 4.15],
  ])("keeps %s exact to three decimals as %s", (computed, exact) => {
    expect(roundQuantity(computed)).toBe(exact)
  })
})

describe("quantityFitsUnit", () => {
  test("takes whole pieces only", () => {
    expect(quantityFitsUnit(250, null)).toBe(true)
    expect(quantityFitsUnit(1.5, null)).toBe(false)
  })

  test("takes up to three decimals in any other unit", () => {
    expect(quantityFitsUnit(1.234, "KGM")).toBe(true)
    expect(quantityFitsUnit(1.2345, "KGM")).toBe(false)
  })
})

describe("priceOfQuantity", () => {
  test.each([
    ["2.35 t at 520.00", 52_000, 2.35, 122_200],
    ["a half rounded away from zero", 900, 0.125, 113],
    ["a discount as its mirror image", -900, 0.125, -113],
    ["a half that a float product would lose", 100, 1.005, 101],
  ])("prices %s", (_, unitAmount, quantity, amount) => {
    expect(priceOfQuantity(Integer(unitAmount), quantity)).toBe(amount)
  })
})
