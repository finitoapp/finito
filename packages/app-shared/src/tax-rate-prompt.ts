import type { ChosenGeneralItem } from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { atom } from "jotai"

export interface TaxRatePrompt {
  readonly title: string
  readonly description: string
  /** Payky's question: which general item (payment/0040). */
  readonly asksGeneralItem?: true
  readonly resolve: (
    taxRateId: TaxRateId | null,
    chosen?: ChosenGeneralItem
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
          resolve: (_taxRateId, chosen) => resolve(chosen ?? null),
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
      readonly generalItem?: ChosenGeneralItem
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
