import { createIdFromString, sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
} from "../shared/schema.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import {
  isKeypadTileEligible,
  type KeypadTileItem,
  keypadTileCatalogItemId,
  keypadTileKey,
  keypadTiles,
  soleCustomKeypadTile,
} from "./keypad-tile-utils.ts"

const reduced = createIdFromString<"TaxRate">("reduced")
const standard = createIdFromString<"TaxRate">("standard")
const taxRates = [
  {
    id: standard,
    rate: TaxRatePercentage(2100),
    deactivatedAt: null,
    generalItemNames: NonEmptyString255("Pivo"),
  },
  {
    id: reduced,
    rate: TaxRatePercentage(1200),
    deactivatedAt: null,
    generalItemNames: null,
  },
]

const tile = (
  id: string,
  overrides: Partial<KeypadTileItem> = {}
): KeypadTileItem => ({
  id: id as CatalogItemId,
  name: NonEmptyString255(id),
  internalName: null,
  unitAmount: null,
  unit: null,
  customPrice: sqliteTrue,
  customUnitQuantity: null,
  customName: null,
  taxRateId: reduced,
  currency: "CZK",
  keypadSortOrder: NonNegativeInteger(0),
  ...overrides,
})

describe("isKeypadTileEligible", () => {
  test.each<{
    readonly case: string
    readonly item: Partial<KeypadTileItem>
    readonly asks: boolean
    readonly eligible: boolean
  }>([
    { case: "no price", item: {}, asks: true, eligible: true },
    {
      case: "a price with Custom price on",
      item: { unitAmount: Integer(5000) },
      asks: true,
      eligible: true,
    },
    {
      case: "a price with Custom price off",
      item: { unitAmount: Integer(5000), customPrice: null },
      asks: true,
      eligible: false,
    },
    {
      case: "Custom quantity on",
      item: { customUnitQuantity: sqliteTrue },
      asks: true,
      eligible: false,
    },
    {
      case: "Custom name on",
      item: { customName: sqliteTrue },
      asks: true,
      eligible: false,
    },
    {
      case: "a discount",
      item: { unitAmount: Integer(-1000), taxRateId: null },
      asks: false,
      eligible: false,
    },
    {
      case: "a unit other than the piece",
      item: { unit: NonEmptyString255("KGM") },
      asks: true,
      eligible: false,
    },
    {
      case: "no rate where the account asks",
      item: { taxRateId: null },
      asks: true,
      eligible: false,
    },
    {
      case: "no rate where the account does not ask",
      item: { taxRateId: null },
      asks: false,
      eligible: true,
    },
    {
      case: "a currency other than the account's",
      item: { currency: "EUR" },
      asks: true,
      eligible: false,
    },
  ])("$case: $eligible", ({ item, asks, eligible }) => {
    expect(
      isKeypadTileEligible(tile("item", item), {
        asksForVatRates: asks,
        currency: "CZK",
      })
    ).toBe(eligible)
  })
})

describe("keypadTiles", () => {
  test("a VAT payer without custom tiles sells the defaults of its active rates, whatever names they keep", () => {
    expect(
      keypadTiles({
        currency: "CZK",
        vatPayer: true,
        asksForVatRates: false,
        taxRates,
        catalogItems: [],
      })
    ).toEqual({
      source: "builtIn",
      tiles: [
        { kind: "builtIn", key: "food", name: "Jídlo", taxRateId: reduced },
        {
          kind: "builtIn",
          key: "nonAlcoholicDrinks",
          name: "Nealkoholické nápoje",
          taxRateId: reduced,
        },
        {
          kind: "builtIn",
          key: "alcoholicDrinks",
          name: "Alkoholické nápoje",
          taxRateId: standard,
        },
      ],
    })
  })

  test("a non-payer without custom tiles sells no tile", () => {
    expect(
      keypadTiles({
        currency: "CZK",
        vatPayer: false,
        asksForVatRates: false,
        taxRates,
        catalogItems: [],
      })
    ).toEqual({ source: "builtIn", tiles: [] })
  })

  test("eligible custom tiles hide every built-in, in the keypad's order", () => {
    expect(
      keypadTiles({
        currency: "CZK",
        vatPayer: true,
        asksForVatRates: true,
        taxRates,
        catalogItems: [
          tile("Lunch", { keypadSortOrder: NonNegativeInteger(2) }),
          tile("Coffee", {
            keypadSortOrder: NonNegativeInteger(0),
            internalName: NonEmptyString255("Espresso"),
          }),
          tile("Wine", {
            keypadSortOrder: NonNegativeInteger(1),
            taxRateId: null,
          }),
          tile("Off", { keypadSortOrder: null }),
        ],
      })
    ).toEqual({
      source: "custom",
      tiles: [
        {
          kind: "catalogItem",
          catalogItemId: "Coffee",
          name: "Espresso",
          taxRateId: reduced,
        },
        {
          kind: "catalogItem",
          catalogItemId: "Lunch",
          name: "Lunch",
          taxRateId: reduced,
        },
      ],
    })
  })

  test("a non-payer's custom tiles are sold too", () => {
    expect(
      keypadTiles({
        currency: "CZK",
        vatPayer: false,
        asksForVatRates: false,
        taxRates: [],
        catalogItems: [tile("Goods", { taxRateId: null })],
      }).tiles
    ).toEqual([
      {
        kind: "catalogItem",
        catalogItemId: "Goods",
        name: "Goods",
        taxRateId: null,
      },
    ])
  })

  test("with no eligible custom tile left the built-ins return", () => {
    expect(
      keypadTiles({
        currency: "CZK",
        vatPayer: true,
        asksForVatRates: true,
        taxRates,
        catalogItems: [
          tile("Priced", { unitAmount: Integer(100), customPrice: null }),
          tile("Euro", { currency: "EUR" }),
        ],
      }).source
    ).toBe("builtIn")
  })
})

describe("soleCustomKeypadTile", () => {
  test("only a single custom tile sells without a key row, never a single built-in one", () => {
    // A payer whose only active rate is 21 %: one built-in tile.
    const builtIn = keypadTiles({
      currency: "CZK",
      vatPayer: true,
      asksForVatRates: true,
      taxRates: taxRates.filter(({ id }) => id === standard),
      catalogItems: [],
    })
    expect(builtIn.tiles).toHaveLength(1)
    expect(soleCustomKeypadTile(builtIn)).toBeUndefined()

    const custom = keypadTiles({
      currency: "CZK",
      vatPayer: true,
      asksForVatRates: true,
      taxRates,
      catalogItems: [tile("Coffee")],
    })
    expect(soleCustomKeypadTile(custom)).toEqual({
      kind: "catalogItem",
      catalogItemId: "Coffee",
      name: "Coffee",
      taxRateId: reduced,
    })
    expect(
      soleCustomKeypadTile(
        keypadTiles({
          currency: "CZK",
          vatPayer: true,
          asksForVatRates: true,
          taxRates,
          catalogItems: [
            tile("Coffee"),
            tile("Tea", { keypadSortOrder: NonNegativeInteger(1) }),
          ],
        })
      )
    ).toBeUndefined()
  })
})

describe("keypad tile identity", () => {
  test("a built-in tile is its rate and name, a catalog tile its item", () => {
    expect(
      keypadTileKey({ kind: "builtIn", name: "Jídlo", taxRateId: reduced })
    ).not.toBe(
      keypadTileKey({ kind: "builtIn", name: "Jídlo", taxRateId: standard })
    )
    expect(
      keypadTileKey({
        kind: "catalogItem",
        catalogItemId: "a" as CatalogItemId,
      })
    ).toBe(
      keypadTileKey({
        kind: "catalogItem",
        catalogItemId: "a" as CatalogItemId,
      })
    )
  })

  test("a copied tile's id is the same on every device", () => {
    expect(keypadTileCatalogItemId({ name: "Jídlo", taxRateId: reduced })).toBe(
      keypadTileCatalogItemId({ name: "Jídlo", taxRateId: reduced })
    )
    expect(
      keypadTileCatalogItemId({ name: "Zboží a služby", taxRateId: null })
    ).not.toBe(keypadTileCatalogItemId({ name: "Jídlo", taxRateId: reduced }))
  })
})
