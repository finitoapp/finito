import type {
  CatalogItemKeypadTile,
  KeypadTile,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
import type { KeypadLine } from "@payky/core/modules/tax-document/tax-document-line-utils"
import { atom, type SetStateAction } from "jotai"
import { evoluCounterAtom } from "./evolu-counter.ts"

const terminalAmountDraftAtom = atom<{
  readonly accountVersion: number
  readonly input: string
}>({ accountVersion: 0, input: "" })

/**
 * The amount typed on home's keypad, as the keypad's input string. It
 * outlives the keypad, so leaving home and coming back keeps a half-typed
 * amount; only creating the payment it charges clears it
 * (`useCreateTerminalPayment`), and the tip screen in between keeps it
 * too. It belongs to the account it was typed in: switching accounts bumps
 * `evoluCounterAtom`, and a draft from an earlier account version reads
 * as empty. The keypad passes this atom down as a prop, so a keypress
 * re-renders only what shows the amount (AGENTS.md).
 */
export const terminalAmountInputAtom = atom(
  (get) => {
    const draft = get(terminalAmountDraftAtom)
    return draft.accountVersion === get(evoluCounterAtom) ? draft.input : ""
  },
  (get, set, update: SetStateAction<string>) => {
    const input =
      typeof update === "function"
        ? update(get(terminalAmountInputAtom))
        : update
    set(terminalAmountDraftAtom, {
      accountVersion: get(evoluCounterAtom),
      input,
    })
  }
)

/**
 * Whether the keypad holds an amount above zero: a digit other than zero is
 * typed. Read by what only changes when the first digit lands or the last
 * one goes (the tile keys, the hint), so typing re-renders neither.
 */
export const terminalAmountTypedAtom = atom((get) =>
  /[1-9]/.test(get(terminalAmountInputAtom))
)

/**
 * A line of home's keypad sale: the tile it sold, as the keypad showed it
 * when the line was made, and its amount.
 */
export interface KeypadSaleLine {
  readonly tile: KeypadTile
  readonly amount: PositiveInteger
}

const keypadSaleDraftAtom = atom<{
  readonly accountVersion: number
  readonly lines: ReadonlyArray<KeypadSaleLine>
}>({ accountVersion: 0, lines: [] })

/**
 * What home's keypad sold so far, one line per keypad tile (payment/0041),
 * kept as the typed amount is: until the payment that charges them, and for
 * the account they were added in.
 */
export const keypadSaleLinesAtom = atom(
  (get) => {
    const draft = get(keypadSaleDraftAtom)
    return draft.accountVersion === get(evoluCounterAtom) ? draft.lines : []
  },
  (get, set, lines: ReadonlyArray<KeypadSaleLine>) => {
    set(keypadSaleDraftAtom, { accountVersion: get(evoluCounterAtom), lines })
  }
)

/** The lines as `createPayment` takes them. */
export const toKeypadLines = (
  lines: ReadonlyArray<KeypadSaleLine>
): ReadonlyArray<KeypadLine> =>
  lines.map(({ tile, amount }) =>
    tile.kind === "builtIn"
      ? { kind: "builtIn", name: tile.name, taxRateId: tile.taxRateId, amount }
      : { kind: "catalogItem", catalogItemId: tile.catalogItemId, amount }
  )

/**
 * What a payment without a bill sells from home's keypad (payment/0041):
 * its lines while they add up to the goods; without lines, the goods as the
 * line of the keypad's one custom tile, whose amount stays typed until the
 * payment is made; else nothing, as for a tip screen reloaded after its
 * lines were lost (its document then waits for a rate, tax-document/0012).
 */
export const keypadLinesOfPayment = ({
  lines,
  goods,
  soleTile,
}: {
  readonly lines: ReadonlyArray<KeypadSaleLine>
  readonly goods: number
  readonly soleTile: CatalogItemKeypadTile | undefined
}): ReadonlyArray<KeypadLine> => {
  if (lines.length === 0) {
    return soleTile === undefined || goods <= 0
      ? []
      : [
          {
            kind: "catalogItem",
            catalogItemId: soleTile.catalogItemId,
            amount: PositiveInteger(goods),
          },
        ]
  }
  return lines.reduce((sum, line) => sum + line.amount, 0) === goods
    ? toKeypadLines(lines)
    : []
}
