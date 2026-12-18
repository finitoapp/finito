import { expect, test } from "vitest"
import { isQuantityText, quantityText, readQuantity } from "./quantity-entry.ts"

test.each([
  ["2,35", "TNE", 2.35],
  ["2.35", "TNE", 2.35],
  ["0,125", "KGM", 0.125],
  ["12,", "KGM", 12],
  ["250", null, 250],
])("%s in %s is %s", (text, unit, quantity) => {
  expect(readQuantity(text, unit)).toEqual({ quantity, error: null })
})

test.each(["", "0", "0,", ",", "abc", "1,2,3", "-1"])(
  "%j is no quantity yet",
  (text) => {
    expect(readQuantity(text, "KGM")).toEqual({ quantity: null, error: null })
  }
)

test("says at most three decimals for a weight and whole numbers for pieces", () => {
  expect(readQuantity("1,2345", "KGM")).toEqual({
    quantity: null,
    error: "quantity.error.decimals",
  })
  expect(readQuantity("1,5", null)).toEqual({
    quantity: null,
    error: "quantity.error.whole",
  })
})

test("a field for pieces takes digits only", () => {
  expect(isQuantityText("1,5", null)).toBe(false)
  expect(isQuantityText("1,5", "TNE")).toBe(true)
})

test("a quantity is written back as it can be typed", () => {
  expect(quantityText(1_250.5, "cs")).toBe("1250,5")
  expect(quantityText(0, "cs")).toBe("")
})
