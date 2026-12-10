import { describe, expect, test } from "vitest"
import { helpGuides } from "@/features/help/help-guides.ts"
import { startContent } from "@/features/start/start-content.ts"
import { startSections } from "@/features/start/start-demo.ts"
import type { Language } from "@/i18n/resources.ts"

const languages: ReadonlyArray<Language> = ["cs", "en", "sk"]

/** Every piece of text the page shows, functions called with a count. */
const textsOf = (value: unknown): ReadonlyArray<string> =>
  typeof value === "string"
    ? [value]
    : typeof value === "function"
      ? [String(value(1, startSections.length))]
      : typeof value === "object" && value !== null
        ? Object.values(value).flatMap(textsOf)
        : []

describe("getting started content", () => {
  // landing/0021, as the help center's getting started had it (landing/0018).
  test("keep the AI assistant out of getting started", () => {
    const mentions = languages.flatMap((language) =>
      textsOf(startContent[language])
        .filter((text) => /\bAI\b|asistent|assistant/iu.test(text))
        .map((text) => `${language}: ${text}`)
    )
    expect(mentions).toEqual([])
  })

  test("walk through the same steps and screens in every language", () => {
    const screens = (language: Language) =>
      startContent[language].setup.steps.map((step) => step.shot)
    for (const language of languages) {
      expect(screens(language)).toEqual(screens("cs"))
      for (const next of startContent[language].finish.next) {
        expect(helpGuides[next.slug]).toBeDefined()
      }
    }
  })
})
