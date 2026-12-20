import {
  type KeypadTile,
  keypadTileKey,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
import type { TaxRateRow } from "@payky/core/modules/tax-rate/tax-rate"
import type {
  TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"
import type { KeypadSaleLine } from "../../atoms/terminal-amount.ts"

const isLineOf = (line: KeypadSaleLine, tile: KeypadTile) =>
  keypadTileKey(line.tile) === keypadTileKey(tile)

/**
 * Adds `amount` to the line of `tile`, or a new line for it: one line per
 * tile, as `createPayment` requires (payment/0041).
 */
export const addKeypadSaleLine = (
  lines: ReadonlyArray<KeypadSaleLine>,
  tile: KeypadTile,
  amount: PositiveInteger
): ReadonlyArray<KeypadSaleLine> =>
  lines.some((line) => isLineOf(line, tile))
    ? lines.map((line) =>
        isLineOf(line, tile)
          ? { ...line, amount: PositiveInteger(line.amount + amount) }
          : line
      )
    : [...lines, { tile, amount }]

export const removeKeypadSaleLine = (
  lines: ReadonlyArray<KeypadSaleLine>,
  tile: KeypadTile
): ReadonlyArray<KeypadSaleLine> =>
  lines.filter((line) => !isLineOf(line, tile))

export const keypadSaleLinesTotal = (lines: ReadonlyArray<KeypadSaleLine>) =>
  lines.reduce((sum, line) => sum + line.amount, 0)

/**
 * What the lines sold at each rate, lowest rate first: the sheet's "of
 * which at VAT …" rows. A line of a tile without a rate, or whose rate
 * `taxRates` no longer has, counts nowhere.
 */
export const totalsPerRate = (
  lines: ReadonlyArray<KeypadSaleLine>,
  taxRates: ReadonlyArray<Pick<TaxRateRow, "id" | "rate">>
): ReadonlyArray<{
  readonly taxRateId: TaxRateId
  readonly rate: TaxRatePercentage
  readonly amount: number
}> =>
  taxRates
    .map((taxRate) => ({
      taxRateId: taxRate.id,
      rate: taxRate.rate,
      amount: keypadSaleLinesTotal(
        lines.filter((line) => line.tile.taxRateId === taxRate.id)
      ),
    }))
    .filter((total) => total.amount > 0)
    .toSorted((one, other) => one.rate - other.rate)

/**
 * Whether home's Charge waits for a tile's key (payment/0042): an amount
 * typed on a keypad with a key row becomes a line only through its tile's
 * key, so Charge stays off rather than asking which tile it was. Without a
 * row (no tile, or one custom tile) the amount is charged as it is.
 */
export const chargeWaitsForTile = ({
  typed,
  showsKeys,
}: {
  readonly typed: number
  readonly showsKeys: boolean
}) => showsKeys && typed > 0
