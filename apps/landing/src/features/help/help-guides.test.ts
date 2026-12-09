import { describe, expect, test } from "vitest"
import {
  blockTexts,
  helpSlugs,
  isHelpSlug,
} from "@/features/help/help-guide.ts"
import {
  helpGuideShots,
  helpGuides,
  helpShotUrl,
} from "@/features/help/help-guides.ts"
import type { Language } from "@/i18n/resources.ts"

const languages: ReadonlyArray<Language> = ["cs", "en", "sk"]

/** Every piece of text a guide shows in `language`. */
const textsOf = (slug: (typeof helpSlugs)[number], language: Language) => {
  const article = helpGuides[slug].content[language]
  return [
    article.title,
    article.description,
    ...article.sections.flatMap((section) => [
      section.title,
      ...section.blocks.flatMap(blockTexts),
    ]),
  ]
}

describe("help guides", () => {
  // A guide's anchors are the same in every language, so a link to one of
  // its sections works whichever language it is read in (landing/0018).
  test("give every guide the same sections in every language", () => {
    for (const slug of helpSlugs) {
      const ids = languages.map((language) =>
        helpGuides[slug].content[language].sections.map((section) => section.id)
      )
      const [first = []] = ids
      expect(new Set(first).size).toBe(first.length)
      for (const other of ids) expect(other).toEqual(first)
    }
  })

  test("link only to guides that exist and to addresses", () => {
    for (const slug of helpSlugs) {
      for (const language of languages) {
        for (const text of textsOf(slug, language)) {
          for (const [, target = ""] of text.matchAll(/\]\(([^)]+)\)/gu)) {
            expect(
              isHelpSlug(target) ||
                target.startsWith("/") ||
                target.startsWith("https://"),
              `${language}/${slug}: ${target}`
            ).toBe(true)
          }
          expect(text.split("**").length % 2, `${language}/${slug}`).toBe(1)
        }
      }
    }
  })

  test("keep the AI assistant out of getting started", () => {
    const mentions = helpSlugs
      .filter((slug) => helpGuides[slug].category === "start")
      .flatMap((slug) =>
        languages.flatMap((language) =>
          textsOf(slug, language)
            .filter((text) => /\bAI\b|asistent|assistant/iu.test(text))
            .map((text) => `${language}/${slug}: ${text}`)
        )
      )
    expect(mentions).toEqual([])
  })

  // The native app's documentation captures every screen a guide shows
  // (`bun run docs:screenshots:native`), in every language.
  test("show only screens the native app's documentation captures", () => {
    expect(helpGuideShots.length).toBeGreaterThan(0)
    for (const shot of new Set(helpGuideShots)) {
      for (const language of languages) {
        expect(helpShotUrl(language, shot), `${language}/${shot}`).toBeDefined()
      }
    }
  })
})
