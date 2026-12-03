import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { atom } from "jotai"

export interface TaxRatePrompt {
  readonly title: string
  readonly description: string
  readonly resolve: (taxRateId: TaxRateId | null) => void
}

export const taxRatePromptQueueAtom = atom<ReadonlyArray<TaxRatePrompt>>([])

export const askTaxRateAtom = atom(
  null,
  (_get, set, prompt: Omit<TaxRatePrompt, "resolve">) =>
    new Promise<TaxRateId | null>((resolve) => {
      set(taxRatePromptQueueAtom, (queue) => [...queue, { ...prompt, resolve }])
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
    }
  ) => {
    const [head, ...rest] = get(taxRatePromptQueueAtom)
    if (head !== answer.prompt) return
    set(taxRatePromptQueueAtom, rest)
    head.resolve(answer.taxRateId)
  }
)

export const dismissTaxRatePromptsAtom = atom(null, (get, set) => {
  const queue = get(taxRatePromptQueueAtom)
  set(taxRatePromptQueueAtom, [])
  for (const prompt of queue) prompt.resolve(null)
})
