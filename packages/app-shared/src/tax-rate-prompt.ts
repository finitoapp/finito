import type { KeypadTile } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import type { ChosenGeneralItem } from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { atom } from "jotai"

export interface TaxRatePrompt {
  readonly title: string
  readonly description: string
  /** Payky's question: which general item (payment/0040). */
  readonly asksGeneralItem?: true
  /** Finito's question: which of these keypad tiles (payment/0041). */
  readonly keypadTiles?: ReadonlyArray<KeypadTile>
  readonly resolve: (
    taxRateId: TaxRateId | null,
    chosen?: ChosenGeneralItem | KeypadTile
  ) => void
}

export const taxRatePromptQueueAtom = atom<ReadonlyArray<TaxRatePrompt>>([])

export const askTaxRateAtom = atom(
  null,
  (_get, set, prompt: Pick<TaxRatePrompt, "title" | "description">) =>
    new Promise<TaxRateId | null>((resolve) => {
      set(taxRatePromptQueueAtom, (queue) => [...queue, { ...prompt, resolve }])
    })
)

export const askGeneralItemAtom = atom(
  null,
  (_get, set, prompt: Pick<TaxRatePrompt, "title" | "description">) =>
    new Promise<ChosenGeneralItem | null>((resolve) => {
      set(taxRatePromptQueueAtom, (queue) => [
        ...queue,
        {
          ...prompt,
          asksGeneralItem: true,
          resolve: (_taxRateId, chosen) =>
            resolve(
              chosen === undefined || "catalogItemId" in chosen ? null : chosen
            ),
        },
      ])
    })
)

/** Asks which of `keypadTiles` the amount sold (payment/0041). */
export const askKeypadTileAtom = atom(
  null,
  (
    _get,
    set,
    prompt: Pick<TaxRatePrompt, "title" | "description"> & {
      readonly keypadTiles: ReadonlyArray<KeypadTile>
    }
  ) =>
    new Promise<KeypadTile | null>((resolve) => {
      set(taxRatePromptQueueAtom, (queue) => [
        ...queue,
        {
          ...prompt,
          resolve: (_taxRateId, chosen) =>
            resolve(prompt.keypadTiles.find((tile) => tile === chosen) ?? null),
        },
      ])
    })
)

export const answerTaxRatePromptAtom = atom(
  null,
  (
    get,
    set,
    answer: {
      readonly prompt: TaxRatePrompt
      readonly taxRateId: TaxRateId | null
      readonly generalItem?: ChosenGeneralItem | KeypadTile
    }
  ) => {
    const [head, ...rest] = get(taxRatePromptQueueAtom)
    if (head !== answer.prompt) return
    set(taxRatePromptQueueAtom, rest)
    head.resolve(answer.taxRateId, answer.generalItem)
  }
)

export const dismissTaxRatePromptsAtom = atom(null, (get, set) => {
  const queue = get(taxRatePromptQueueAtom)
  set(taxRatePromptQueueAtom, [])
  for (const prompt of queue) prompt.resolve(null)
})
