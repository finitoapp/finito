import { landingRoute } from "@/core/landing-documents.ts"
import { landingSite } from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import { blockTexts, helpSlugs } from "@/features/help/help-guide.ts"
import { helpGuidePaths, helpGuides } from "@/features/help/help-guides.ts"
import {
  type HelpSearchHit,
  type HelpSearchIndex,
  searchWords,
} from "@/features/help/help-search.ts"
import type { Language } from "@/i18n/resources.ts"

// Sections every guide has: a search for them would list every guide again.
const commonSections: ReadonlySet<string> = new Set([
  "v-kostce",
  "co-budete-potrebovat",
  "postup",
  "kdyz-neco-nejde",
  "caste-otazky",
])

/** A guide's text as it reads: the brand filled in, its marks dropped. */
const plain = (language: Language, text: string): string =>
  fillLandingCopy(landingSite, language, text)
    .replace(/\*\*([^*]+)\*\*/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/gu, "$1")

/**
 * The words of `text` once each, without a word another one starts with: a
 * query word starting the dropped one starts the longer one too, so
 * `searchHelp` finds the same, and the index the page carries stays small.
 */
const distinctWords = (text: string): string => {
  const sorted = [...new Set(searchWords(text))].sort()
  return sorted
    .filter((word, index) => !(sorted[index + 1]?.startsWith(word) ?? false))
    .join(" ")
}

/**
 * Everything a search in `language` looks through, built on the server: the
 * page hands its search island this index alone, never the guides.
 */
export function helpSearchIndex(language: Language): HelpSearchIndex {
  const guides: HelpSearchIndex["guides"][number][] = []
  const sections: HelpSearchHit[] = []
  const questions: HelpSearchHit[] = []
  for (const slug of helpSlugs) {
    const article = helpGuides[slug].content[language]
    const address = helpGuidePaths(slug)[language]
    // A guide is one of the landing's documents: it always has a route.
    const path = landingRoute(address) ?? address
    const title = plain(language, article.title)
    const description = plain(language, article.description)
    const body = article.sections.flatMap((section) => [
      section.title,
      ...section.blocks.flatMap(blockTexts),
    ])
    guides.push({
      hit: { title, detail: description, route: path },
      text: distinctWords(plain(language, body.join(" "))),
    })
    for (const section of article.sections) {
      if (!commonSections.has(section.id)) {
        sections.push({
          title: plain(language, section.title),
          detail: title,
          route: `${path}#${section.id}`,
        })
      }
      for (const block of section.blocks) {
        if (block.kind !== "faq") continue
        for (const item of block.items) {
          questions.push({
            title: plain(language, item.question),
            detail: title,
            route: `${path}#${section.id}`,
          })
        }
      }
    }
  }
  return { guides, sections, questions }
}
