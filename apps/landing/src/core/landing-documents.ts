import type { LandingSitePaths } from "@payky/web-shared/landing-redirect"
import {
  type HelpSlug,
  helpSlugs,
  isHelpSlug,
} from "@/features/help/help-guide.ts"
import type { Language } from "@/i18n/resources.ts"
import { landingSite } from "./landing-site.ts"

export const landingLanguages = Object.keys(
  landingSite.paths.home
) as ReadonlyArray<Language>

/**
 * The landing documents: the home page, the EET 2.0 page, the page on how
 * the app works, the privacy policy, and the card terminal documentation
 * (landing/0015), the EET certificate handoff (eet/0016), the help center's
 * index (landing/0018) and getting started (landing/0021), which only
 * Finito's landing has.
 */
const allLandingDocuments = [
  "home",
  "eet",
  "tech",
  "privacy",
  "terminal",
  "certificate",
  "help",
  "start",
] as const satisfies ReadonlyArray<keyof LandingSitePaths>

export type SiteDocument = (typeof allLandingDocuments)[number]

/** A help guide (landing/0018), a document of its own under the help center. */
type HelpGuideDocument = `help/${HelpSlug}`

export type LandingDocument = SiteDocument | HelpGuideDocument

/** The guide `document` is, if it is one. */
export const guideOf = (document: LandingDocument): HelpSlug | undefined => {
  const slug = document.startsWith("help/") ? document.slice(5) : ""
  return isHelpSlug(slug) ? slug : undefined
}

/** The documents a brand's site has addresses for, a help center's guides too. */
export const siteDocuments = (
  paths: LandingSitePaths
): ReadonlyArray<LandingDocument> => [
  ...allLandingDocuments.filter((document) => paths[document] !== undefined),
  ...(paths.help === undefined
    ? []
    : helpSlugs.map((slug): HelpGuideDocument => `help/${slug}`)),
]

/** The documents this build exports. */
export const landingDocuments = siteDocuments(landingSite.paths)

/** A guide's address in every language: its slug under the help center's `index`. */
export const guidePathsUnder = (
  index: Readonly<Record<Language, string>>,
  slug: HelpSlug
): Readonly<Record<Language, string>> => ({
  cs: `${index.cs}/${slug}`,
  en: `${index.en}/${slug}`,
  sk: `${index.sk}/${slug}`,
})

/** `document`'s addresses on a site with `paths`, if it has the document. */
export const siteDocumentPaths = (
  paths: LandingSitePaths,
  document: LandingDocument
): Readonly<Record<Language, string>> | undefined => {
  const guide = guideOf(document)
  if (guide === undefined) return paths[document as SiteDocument]
  return paths.help === undefined
    ? undefined
    : guidePathsUnder(paths.help, guide)
}

/** `document`'s addresses on this landing, which must have it. */
export const documentPaths = (
  document: LandingDocument
): Readonly<Record<Language, string>> => {
  const paths = siteDocumentPaths(landingSite.paths, document)
  if (paths === undefined) {
    throw new Error(`This landing has no ${document} document.`)
  }
  return paths
}

/** `document`'s address in `language`, under the brand's own site. */
export const pageUrl = (document: LandingDocument, language: Language) =>
  `${landingSite.siteUrl}${documentPaths(document)[language]}`

/** Every address this build has a document at, as its links name them. */
const documentAddresses: ReadonlySet<string> = new Set(
  landingDocuments.flatMap((document) => Object.values(documentPaths(document)))
)

/** What Next's `basePath` (next.config.ts) puts before every route. */
const basePath =
  landingSite.paths.home.cs === "/" ? "" : landingSite.paths.home.cs

/**
 * A link's address as Next's router takes it, if it is one of this landing's
 * documents (landing/0022): without the `basePath`, which the router adds
 * itself, so Payky's `/landing/en` is `/en` and `/landing#contact` is
 * `/#contact`. `undefined` for any other address: the app's on Payky's
 * shared origin, a file, another site, an anchor on the page.
 */
export function landingRoute(href: string): string | undefined {
  const [, path = "", rest = ""] = /^([^#?]*)(.*)$/u.exec(href) ?? []
  if (!documentAddresses.has(path)) return undefined
  return `${path.slice(basePath.length) || "/"}${rest}`
}
