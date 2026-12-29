import { createIdFromString } from "@evolu/common"

import type { FiatCurrency } from "../shared/schema.ts"
import {
  type GeneralItemKey,
  keypadSaleLineName,
  offeredGeneralItems,
} from "../tax-document/tax-document-line-utils.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import type { CatalogItemRow } from "./catalog-item.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import {
  asksForName,
  asksForPrice,
  asksForQuantity,
  getStaffDisplayName,
  isDiscountPrice,
} from "./catalog-item-utils.ts"

/** A built-in tile: not stored, a default general item of an active rate. */
export interface BuiltInKeypadTile {
  readonly kind: "builtIn"
  /** Names it in the app's language; none for the non-payer's one tile. */
  readonly key: GeneralItemKey | undefined
  /** The Czech name its document lists. */
  readonly name: string
  readonly taxRateId: TaxRateId
}

/** A catalog item the merchant put on the keypad. */
export interface CatalogItemKeypadTile {
  readonly kind: "catalogItem"
  readonly catalogItemId: CatalogItemId
  readonly name: string
  readonly taxRateId: TaxRateId | null
}

export type KeypadTile = BuiltInKeypadTile | CatalogItemKeypadTile

/**
 * The tile an edit is for: a built-in one by its place in
 * `builtInKeypadTiles`, which the edit first copies into catalog items, or
 * a catalog item on the keypad.
 */
export type KeypadTileRef =
  | { readonly kind: "builtIn"; readonly index: number }
  | { readonly kind: "catalogItem"; readonly catalogItemId: CatalogItemId }

/**
 * The ref of the tile at this place of a list `keypadTiles` or
 * `builtInKeypadTiles` made: a built-in tile is its place, since the two
 * lists keep the same built-in tiles in the same order wherever the keypad
 * shows them (a VAT payer's).
 */
export const keypadTileRef = (
  tile: KeypadTile | ShownBuiltInKeypadTile,
  index: number
): KeypadTileRef =>
  tile.kind === "catalogItem"
    ? { kind: "catalogItem", catalogItemId: tile.catalogItemId }
    : { kind: "builtIn", index }

/** The built-in set as the settings show it: a non-payer's tile has no rate. */
export type ShownBuiltInKeypadTile = Omit<BuiltInKeypadTile, "taxRateId"> & {
  readonly taxRateId: TaxRateId | null
}

type KeypadTileRate = Parameters<typeof offeredGeneralItems>[0][number]

export type KeypadTileItem = Pick<
  CatalogItemRow,
  | "id"
  | "name"
  | "internalName"
  | "unitAmount"
  | "unit"
  | "customPrice"
  | "customUnitQuantity"
  | "customName"
  | "taxRateId"
  | "currency"
  | "keypadSortOrder"
>

/**
 * Whether a catalog item can sell as a keypad tile (payment/0041): one piece
 * at the price typed in the account's currency, so it asks for its price and
 * nothing else, is no discount, sells by the piece, is priced in that
 * currency (`createPayment` refuses another), and has a rate where the
 * account asks for one (catalog/0016).
 */
export const isKeypadTileEligible = (
  item: Omit<
    KeypadTileItem,
    "id" | "name" | "internalName" | "keypadSortOrder"
  >,
  {
    asksForVatRates,
    currency,
  }: { readonly asksForVatRates: boolean; readonly currency: FiatCurrency }
): boolean =>
  item.currency === currency &&
  asksForPrice(item) &&
  !asksForQuantity(item) &&
  !asksForName(item) &&
  !isDiscountPrice(item.unitAmount) &&
  item.unit === null &&
  (!asksForVatRates || item.taxRateId !== null)

/**
 * The built-in tiles the settings show: a VAT payer's default general items
 * of its active rates, whatever names the rates keep, or a non-payer's one
 * "Zboží a služby", which sells as a plain amount.
 */
export const builtInKeypadTiles = ({
  vatPayer,
  taxRates,
}: {
  readonly vatPayer: boolean
  readonly taxRates: ReadonlyArray<KeypadTileRate>
}): ReadonlyArray<ShownBuiltInKeypadTile> =>
  vatPayer
    ? offeredGeneralItems(
        taxRates.map((taxRate) => ({ ...taxRate, generalItemNames: null }))
      ).map(({ key, name, taxRateId }) => ({
        kind: "builtIn",
        key,
        name,
        taxRateId,
      }))
    : [
        {
          kind: "builtIn",
          key: undefined,
          name: keypadSaleLineName,
          taxRateId: null,
        },
      ]

/**
 * What the keypad sells by (payment/0041): the eligible catalog items on it
 * in their order, or with none of them the built-in set, which for a
 * non-payer is no tile at all.
 */
export const keypadTiles = ({
  vatPayer,
  asksForVatRates,
  currency,
  taxRates,
  catalogItems,
}: {
  readonly vatPayer: boolean
  readonly asksForVatRates: boolean
  /** The account's: an item in another one is not offered. */
  readonly currency: FiatCurrency
  readonly taxRates: ReadonlyArray<KeypadTileRate>
  readonly catalogItems: ReadonlyArray<KeypadTileItem>
}): {
  readonly source: "custom" | "builtIn"
  readonly tiles: ReadonlyArray<KeypadTile>
} => {
  const custom = catalogItems
    .filter(
      (item) =>
        item.keypadSortOrder !== null &&
        isKeypadTileEligible(item, { asksForVatRates, currency })
    )
    .toSorted(
      (one, other) => (one.keypadSortOrder ?? 0) - (other.keypadSortOrder ?? 0)
    )
  if (custom.length > 0) {
    return {
      source: "custom",
      tiles: custom.map((item) => ({
        kind: "catalogItem",
        catalogItemId: item.id,
        name: getStaffDisplayName(item),
        taxRateId: item.taxRateId,
      })),
    }
  }
  return {
    source: "builtIn",
    tiles: builtInKeypadTiles({ vatPayer, taxRates }).flatMap((tile) =>
      tile.taxRateId === null ? [] : [{ ...tile, taxRateId: tile.taxRateId }]
    ),
  }
}

/**
 * The one tile a keypad sells by without a key row (payment/0041): a single
 * custom tile, the typed amount being its line. A single built-in tile is
 * none: it shows its key as two do, so a sale never goes silently to a
 * rate and a name the merchant did not choose.
 */
export const soleCustomKeypadTile = ({
  source,
  tiles,
}: ReturnType<typeof keypadTiles>): CatalogItemKeypadTile | undefined => {
  const [tile] = tiles
  return source === "custom" &&
    tiles.length === 1 &&
    tile?.kind === "catalogItem"
    ? tile
    : undefined
}

/** One key per tile, so a sale keeps one line per tile. */
export const keypadTileKey = (
  tile:
    | Pick<BuiltInKeypadTile, "kind" | "name" | "taxRateId">
    | Pick<CatalogItemKeypadTile, "kind" | "catalogItemId">
): string =>
  tile.kind === "builtIn"
    ? `builtIn ${tile.taxRateId} ${tile.name}`
    : `catalogItem ${tile.catalogItemId}`

/**
 * The id of the catalog item a built-in tile or a rate's general item becomes,
 * the same on every device, so two devices copying one tile write one row.
 */
export const keypadTileCatalogItemId = ({
  name,
  taxRateId,
}: {
  readonly name: string
  readonly taxRateId: TaxRateId | null
}): CatalogItemId =>
  createIdFromString<"CatalogItem">(
    `keypad-tile:${taxRateId ?? "none"}:${name}`
  )
