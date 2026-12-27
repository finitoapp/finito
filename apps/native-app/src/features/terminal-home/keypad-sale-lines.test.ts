import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import type { KeypadTile } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { describe, expect, test } from "vitest"
import {
  keypadLinesOfPayment,
  toKeypadLines,
} from "../../atoms/terminal-amount.ts"
import {
  addKeypadSaleLine,
  chargeWaitsForTile,
  keypadKeys,
  keypadSaleLinesTotal,
  tapKeypadKey,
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

  test("a tap with nothing typed deletes the tile's line, with an amount adds to it (payment/0045)", () => {
    const lines = addKeypadSaleLine(
      addKeypadSaleLine([], food, PositiveInteger(5_800)),
      drinks,
      PositiveInteger(2_500)
    )
    const tap = (tile: KeypadTile, typed: number, offered = true) =>
      tapKeypadKey({ lines, tile, offered, typed }).map((line) => [
        line.tile.name,
        line.amount,
      ])
    expect(tap(food, 0)).toEqual([["Nealkoholické nápoje", 2_500]])
    expect(tap(food, 100)).toEqual([
      ["Jídlo", 5_900],
      ["Nealkoholické nápoje", 2_500],
    ])
    const unchanged = [
      ["Jídlo", 5_800],
      ["Nealkoholické nápoje", 2_500],
    ]
    expect(tap(alcohol, 0)).toEqual(unchanged)
    // A tile the keypad no longer has takes no amount, only gives its line up.
    expect(tap(food, 100, false)).toEqual(unchanged)
    expect(tap(food, 0, false)).toEqual([["Nealkoholické nápoje", 2_500]])
  })

  test("a line keeps a key after its tile left the keypad (payment/0045)", () => {
    const lines = [coffee, food].map((tile) => ({
      tile,
      amount: PositiveInteger(100),
    }))
    expect(
      keypadKeys([food, alcohol], lines).map(({ tile, offered }) => [
        tile.name,
        offered,
      ])
    ).toEqual([
      ["Jídlo", true],
      ["Alkoholické nápoje", true],
      ["Káva", false],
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
