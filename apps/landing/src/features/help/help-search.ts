/*
 * The help center's search, run in the browser as one types: no copy and no
 * guide here, so its island can import it. The server builds the index it
 * searches (`help-search-index.ts`) and hands it the page's language only.
 */

/** What a search finds: a guide, one of its sections or one of its questions. */
export interface HelpSearchHit {
  readonly title: string
  /** The guide's title under a section or a question, its description under a guide. */
  readonly detail: string
  /** Where it is, as Next's router takes it (`landingRoute`). */
  readonly route: string
}

export interface HelpSearchResults {
  readonly guides: ReadonlyArray<HelpSearchHit>
  readonly sections: ReadonlyArray<HelpSearchHit>
  readonly questions: ReadonlyArray<HelpSearchHit>
}

/**
 * Everything a search looks through, in one language: what the page hands
 * its search island. A hit is found first by its title (and a guide's
 * description), then a guide by the rest of its text.
 */
export interface HelpSearchIndex {
  readonly guides: ReadonlyArray<{
    readonly hit: HelpSearchHit
    /** The words of the guide's text, space-separated. */
    readonly text: string
  }>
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

/** A text's words, without accents and case. */
export const searchWords = (text: string): ReadonlyArray<string> =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== "")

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
  const stems = searchWords(query).map((word) =>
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
  const byTitle = (hit: HelpSearchHit): Entry => ({
    hit,
    words: searchWords(hit.title),
    moreWords: [],
  })
  return {
    guides: find(
      index.guides.map(({ hit, text }) => ({
        hit,
        words: searchWords(`${hit.title} ${hit.detail}`),
        moreWords: text.split(" "),
      })),
      5
    ),
    sections: find(index.sections.map(byTitle), 5),
    questions: find(index.questions.map(byTitle), 3),
  }
}
