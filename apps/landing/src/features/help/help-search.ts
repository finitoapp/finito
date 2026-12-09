import { landingSite } from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import { blockTexts, helpSlugs } from "@/features/help/help-guide.ts"
import { helpGuidePaths, helpGuides } from "@/features/help/help-guides.ts"
import type { Language } from "@/i18n/resources.ts"

/** What a search finds: a guide, one of its sections or one of its questions. */
export interface HelpSearchHit {
  readonly title: string
  /** The guide's title under a section or a question, its description under a guide. */
  readonly detail: string
  readonly href: string
}

export interface HelpSearchResults {
  readonly guides: ReadonlyArray<HelpSearchHit>
  readonly sections: ReadonlyArray<HelpSearchHit>
  readonly questions: ReadonlyArray<HelpSearchHit>
}

interface Entry {
  readonly hit: HelpSearchHit
  /** The words a hit is found by first. */
  readonly words: ReadonlyArray<string>
  /** The words it is also found by, ranked after the first. */
  readonly moreWords: ReadonlyArray<string>
}

export interface HelpSearchIndex {
  readonly guides: ReadonlyArray<Entry>
  readonly sections: ReadonlyArray<Entry>
  readonly questions: ReadonlyArray<Entry>
}

// Sections every guide has: a search for them would list every guide again.
const commonSections: ReadonlySet<string> = new Set([
  "v-kostce",
  "co-budete-potrebovat",
  "postup",
  "kdyz-neco-nejde",
  "caste-otazky",
])

const words = (text: string): ReadonlyArray<string> =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== "")

/** A guide's text as it reads: the brand filled in, its marks dropped. */
const plain = (language: Language, text: string): string =>
  fillLandingCopy(landingSite, language, text)
    .replace(/\*\*([^*]+)\*\*/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/gu, "$1")

/** Everything a search in `language` looks through, built once per language. */
export function helpSearchIndex(language: Language): HelpSearchIndex {
  const guides: Entry[] = []
  const sections: Entry[] = []
  const questions: Entry[] = []
  for (const slug of helpSlugs) {
    const article = helpGuides[slug].content[language]
    const path = helpGuidePaths(slug)[language]
    const title = plain(language, article.title)
    const description = plain(language, article.description)
    const body = article.sections.flatMap((section) => [
      section.title,
      ...section.blocks.flatMap(blockTexts),
    ])
    guides.push({
      hit: { title, detail: description, href: path },
      words: words(`${title} ${description}`),
      moreWords: words(plain(language, body.join(" "))),
    })
    for (const section of article.sections) {
      if (!commonSections.has(section.id)) {
        sections.push({
          hit: {
            title: plain(language, section.title),
            detail: title,
            href: `${path}#${section.id}`,
          },
          words: words(plain(language, section.title)),
          moreWords: [],
        })
      }
      for (const block of section.blocks) {
        if (block.kind !== "faq") continue
        for (const item of block.items) {
          questions.push({
            hit: {
              title: plain(language, item.question),
              detail: title,
              href: `${path}#${section.id}`,
            },
            words: words(plain(language, item.question)),
            moreWords: [],
          })
        }
      }
    }
  }
  return { guides, sections, questions }
}

/**
 * The hits for `query`: every word of it must start a word of the hit, its
 * last two letters dropped from a word longer than four, so Czech and Slovak
 * endings still match (`platby` finds `platba`). Accents and case don't count.
 * ponytail: a prefix match without ranking; a real index (MiniSearch) once
 * the guides outgrow it.
 */
export function searchHelp(
  index: HelpSearchIndex,
  query: string
): HelpSearchResults {
  const stems = words(query).map((word) =>
    word.length > 4 ? word.slice(0, -2) : word
  )
  const matches = (found: ReadonlyArray<string>) =>
    stems.length > 0 &&
    stems.every((stem) => found.some((word) => word.startsWith(stem)))
  const find = (entries: ReadonlyArray<Entry>, limit: number) => {
    const first = entries.filter((entry) => matches(entry.words))
    const more = entries.filter(
      (entry) =>
        !first.includes(entry) && matches([...entry.words, ...entry.moreWords])
    )
    return [...first, ...more].slice(0, limit).map((entry) => entry.hit)
  }
  return {
    guides: find(index.guides, 5),
    sections: find(index.sections, 5),
    questions: find(index.questions, 3),
  }
}
