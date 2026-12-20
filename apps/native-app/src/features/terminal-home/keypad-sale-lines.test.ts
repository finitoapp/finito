import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import type { KeypadTile } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"
import { describe, expect, test } from "vitest"
import {
  keypadLinesOfPayment,
  toKeypadLines,
} from "../../atoms/terminal-amount.ts"
import {
  addKeypadSaleLine,
  chargeWaitsForTile,
  keypadSaleLinesTotal,
  removeKeypadSaleLine,
  totalsPerRate,
} from "./keypad-sale-lines.ts"

const reduced = "reduced" as TaxRateId
const standard = "standard" as TaxRateId
const builtIn = (name: string, taxRateId: TaxRateId): KeypadTile => ({
  kind: "builtIn",
  key: undefined,
  name,
  taxRateId,
})
const food = builtIn("Jídlo", reduced)
const drinks = builtIn("Nealkoholické nápoje", reduced)
const alcohol = builtIn("Alkoholické nápoje", standard)
const coffee: KeypadTile = {
  kind: "catalogItem",
  catalogItemId: "coffee" as CatalogItemId,
  name: "Káva",
  taxRateId: reduced,
}
const bag: KeypadTile = {
  kind: "catalogItem",
  catalogItemId: "bag" as CatalogItemId,
  name: "Taška",
  taxRateId: null,
}

describe("keypad sale lines", () => {
  test("adds to the line of the same tile, else appends one", () => {
    const lines = [food, alcohol, coffee, food, builtIn("Jídlo", standard)]
      .map((tile, index) => ({
        tile,
        amount: PositiveInteger(100 * (index + 1)),
      }))
      .reduce(
        (sum, { tile, amount }) => addKeypadSaleLine(sum, tile, amount),
        addKeypadSaleLine([], drinks, PositiveInteger(50))
      )
    expect(lines.map(({ tile, amount }) => [tile.name, amount])).toEqual([
      ["Nealkoholické nápoje", 50],
      ["Jídlo", 500],
      ["Alkoholické nápoje", 200],
      ["Káva", 300],
      ["Jídlo", 500],
    ])
    expect(keypadSaleLinesTotal(lines)).toBe(1550)
    expect(
      removeKeypadSaleLine(lines, food).map(({ tile }) => tile.name)
    ).toEqual(["Nealkoholické nápoje", "Alkoholické nápoje", "Káva", "Jídlo"])
    expect(toKeypadLines(lines.slice(2, 4))).toEqual([
      {
        kind: "builtIn",
        name: "Alkoholické nápoje",
        taxRateId: standard,
        amount: 200,
      },
      { kind: "catalogItem", catalogItemId: "coffee", amount: 300 },
    ])
  })

  test("totals each rate, lowest first, and skips an unknown rate or none", () => {
    const lines = [
      { tile: alcohol, amount: PositiveInteger(12_000) },
      { tile: food, amount: PositiveInteger(45_000) },
      { tile: drinks, amount: PositiveInteger(8_500) },
      { tile: coffee, amount: PositiveInteger(500) },
      { tile: bag, amount: PositiveInteger(300) },
      {
        tile: builtIn("Gone", "gone" as TaxRateId),
        amount: PositiveInteger(1),
      },
    ]
    const taxRates = [
      { id: standard, rate: TaxRatePercentage(2100) },
      { id: reduced, rate: TaxRatePercentage(1200) },
      { id: "zero" as TaxRateId, rate: TaxRatePercentage(0) },
    ]
    expect(totalsPerRate(lines, taxRates)).toEqual([
      { taxRateId: reduced, rate: 1200, amount: 54_000 },
      { taxRateId: standard, rate: 2100, amount: 12_000 },
    ])
  })

  test("a payment sells its lines, or without them the goods as the one custom tile's line", () => {
    const soleTile = {
      kind: "catalogItem",
      catalogItemId: "coffee" as CatalogItemId,
      name: "Káva",
      taxRateId: reduced,
    } as const
    expect(keypadLinesOfPayment({ lines: [], goods: 9_000, soleTile })).toEqual(
      [
        {
          kind: "catalogItem",
          catalogItemId: "coffee",
          amount: 9_000,
        },
      ]
    )
    expect(
      keypadLinesOfPayment({ lines: [], goods: 9_000, soleTile: undefined })
    ).toEqual([])
    const lines = addKeypadSaleLine([], food, PositiveInteger(9_000))
    expect(keypadLinesOfPayment({ lines, goods: 9_000, soleTile })).toEqual(
      toKeypadLines(lines)
    )
    // Lines that no longer add up to the goods are not what it sells.
    expect(keypadLinesOfPayment({ lines, goods: 5_000, soleTile })).toEqual([])
  })

  test("an amount typed on a key row waits for its tile before Charge", () => {
    expect(chargeWaitsForTile({ typed: 19500, showsKeys: true })).toBe(true)
    expect(chargeWaitsForTile({ typed: 0, showsKeys: true })).toBe(false)
    expect(chargeWaitsForTile({ typed: 19500, showsKeys: false })).toBe(false)
  })
})
