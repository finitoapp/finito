import { PositiveInteger } from "@payky/core/modules/shared/schema"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"
import { describe, expect, test } from "vitest"
import {
  addKeypadSaleLine,
  keypadSaleLinesTotal,
  removeKeypadSaleLine,
  totalsPerRate,
} from "./keypad-sale-lines.ts"

const reduced = "reduced" as TaxRateId
const standard = "standard" as TaxRateId
const food = { name: "Jídlo", taxRateId: reduced }
const drinks = { name: "Nealkoholické nápoje", taxRateId: reduced }
const alcohol = { name: "Alkoholické nápoje", taxRateId: standard }

describe("keypad sale lines", () => {
  test("adds to the line of the same general item, else appends one", () => {
    const lines = [food, alcohol, food, { ...food, taxRateId: standard }]
      .map((item, index) => ({
        item,
        amount: PositiveInteger(100 * (index + 1)),
      }))
      .reduce(
        (sum, { item, amount }) => addKeypadSaleLine(sum, item, amount),
        addKeypadSaleLine([], drinks, PositiveInteger(50))
      )
    expect(lines).toEqual([
      { ...drinks, amount: 50 },
      { ...food, amount: 400 },
      { ...alcohol, amount: 200 },
      { ...food, taxRateId: standard, amount: 400 },
    ])
    expect(keypadSaleLinesTotal(lines)).toBe(1050)
    expect(removeKeypadSaleLine(lines, food)).toEqual([
      { ...drinks, amount: 50 },
      { ...alcohol, amount: 200 },
      { ...food, taxRateId: standard, amount: 400 },
    ])
  })

  test("totals each rate, lowest first, and skips an unknown rate", () => {
    const lines = [
      { ...alcohol, amount: PositiveInteger(12_000) },
      { ...food, amount: PositiveInteger(45_000) },
      { ...drinks, amount: PositiveInteger(8_500) },
      {
        name: "Gone",
        taxRateId: "gone" as TaxRateId,
        amount: PositiveInteger(1),
      },
    ]
    const taxRates = [
      { id: standard, rate: TaxRatePercentage(2100) },
      { id: reduced, rate: TaxRatePercentage(1200) },
      { id: "zero" as TaxRateId, rate: TaxRatePercentage(0) },
    ]
    expect(totalsPerRate(lines, taxRates)).toEqual([
      { taxRateId: reduced, rate: 1200, amount: 53_500 },
      { taxRateId: standard, rate: 2100, amount: 12_000 },
    ])
  })
})
