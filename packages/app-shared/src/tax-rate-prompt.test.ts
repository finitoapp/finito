import { createIdFromString } from "@evolu/common"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { createStore } from "jotai"
import { describe, expect, test } from "vitest"

import {
  answerTaxRatePromptAtom,
  askTaxRateAtom,
  dismissTaxRatePromptsAtom,
  taxRatePromptQueueAtom,
} from "./tax-rate-prompt.ts"

const question = { title: "VAT rate of the item", description: "Koláč" }
const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId

const headOf = (store: ReturnType<typeof createStore>) => {
  const [head] = store.get(taxRatePromptQueueAtom)
  if (head === undefined) throw new Error("No prompt is queued.")
  return head
}

describe("tax rate prompt queue", () => {
  test("answers prompts in the order they were asked", async () => {
    const store = createStore()
    const first = store.set(askTaxRateAtom, question)
    const second = store.set(askTaxRateAtom, question)

    store.set(answerTaxRatePromptAtom, {
      prompt: headOf(store),
      taxRateId: reduced,
    })
    store.set(answerTaxRatePromptAtom, {
      prompt: headOf(store),
      taxRateId: null,
    })

    expect(await first).toBe(reduced)
    expect(await second).toBeNull()
    expect(store.get(taxRatePromptQueueAtom)).toEqual([])
  })

  test("a second answer to a prompt already answered leaves the next one waiting", async () => {
    const store = createStore()
    const first = store.set(askTaxRateAtom, question)
    void store.set(askTaxRateAtom, question)
    const answered = headOf(store)

    store.set(answerTaxRatePromptAtom, { prompt: answered, taxRateId: reduced })
    store.set(answerTaxRatePromptAtom, { prompt: answered, taxRateId: null })

    expect(await first).toBe(reduced)
    expect(store.get(taxRatePromptQueueAtom)).toHaveLength(1)
  })

  test("dismissing answers every waiting prompt with no rate", async () => {
    const store = createStore()
    const waiting = [
      store.set(askTaxRateAtom, question),
      store.set(askTaxRateAtom, question),
    ]

    store.set(dismissTaxRatePromptsAtom)

    expect(await Promise.all(waiting)).toEqual([null, null])
    expect(store.get(taxRatePromptQueueAtom)).toEqual([])
  })
})
