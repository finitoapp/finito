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
 * one goes (the general item keys, the hint), so typing re-renders neither.
 */
export const terminalAmountTypedAtom = atom((get) =>
  /[1-9]/.test(get(terminalAmountInputAtom))
)

const keypadSaleDraftAtom = atom<{
  readonly accountVersion: number
  readonly lines: ReadonlyArray<KeypadLine>
}>({ accountVersion: 0, lines: [] })

/**
 * What home's keypad sold so far, one line per general item
 * (payment/0040), kept as the typed amount is: until the payment that
 * charges them, and for the account they were added in.
 */
export const keypadSaleLinesAtom = atom(
  (get) => {
    const draft = get(keypadSaleDraftAtom)
    return draft.accountVersion === get(evoluCounterAtom) ? draft.lines : []
  },
  (get, set, lines: ReadonlyArray<KeypadLine>) => {
    set(keypadSaleDraftAtom, { accountVersion: get(evoluCounterAtom), lines })
  }
)
