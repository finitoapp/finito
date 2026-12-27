import {
  type KeypadTile,
  keypadTileKey,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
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

const removeKeypadSaleLine = (
  lines: ReadonlyArray<KeypadSaleLine>,
  tile: KeypadTile
): ReadonlyArray<KeypadSaleLine> =>
  lines.filter((line) => !isLineOf(line, tile))

export const keypadSaleLinesTotal = (lines: ReadonlyArray<KeypadSaleLine>) =>
  lines.reduce((sum, line) => sum + line.amount, 0)

/**
 * The keys of the row: the keypad's tiles, then the tiles of lines it no
 * longer sells by (removed or edited since the line was made, here or on
 * another device). Such a key only shows its line and deletes it, since the
 * keys are the one place a line is seen (payment/0045).
 */
export const keypadKeys = (
  tiles: ReadonlyArray<KeypadTile>,
  lines: ReadonlyArray<KeypadSaleLine>
): ReadonlyArray<{ readonly tile: KeypadTile; readonly offered: boolean }> => [
  ...tiles.map((tile) => ({ tile, offered: true })),
  ...lines
    .filter((line) => !tiles.some((tile) => isLineOf(line, tile)))
    .map(({ tile }) => ({ tile, offered: false })),
]

/**
 * The lines after a tap on a tile's key (payment/0045): a typed amount goes
 * to the tile's line, and with nothing typed the tap deletes that line. A
 * tile no longer offered takes no amount.
 */
export const tapKeypadKey = ({
  lines,
  tile,
  offered,
  typed,
}: {
  readonly lines: ReadonlyArray<KeypadSaleLine>
  readonly tile: KeypadTile
  readonly offered: boolean
  readonly typed: number
}): ReadonlyArray<KeypadSaleLine> => {
  if (typed <= 0) return removeKeypadSaleLine(lines, tile)
  return offered
    ? addKeypadSaleLine(lines, tile, PositiveInteger(typed))
    : lines
}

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
