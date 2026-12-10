import {
  type HelpSlug,
  helpSlugs,
  isHelpSlug,
} from "@/features/help/help-guide.ts"
import type { Language } from "@/i18n/resources.ts"

/**
 * What a landing route gets from Next: the language of a `[lang]` route,
 * none on a Czech one, whose address has no language (landing/0004), and a
 * help guide's slug (landing/0018).
 */
export interface LandingRouteProps {
  readonly params: Promise<{ readonly lang?: string; readonly slug?: string }>
}

const routeLanguages = ["en", "sk"] as const satisfies ReadonlyArray<Language>

/** The `[lang]` routes' languages; Czech sits at the bare addresses. */
export const generateLanguageParams = () =>
  routeLanguages.map((lang) => ({ lang }))

/** The language of a route's address. */
export async function routeLanguage({
  params,
}: LandingRouteProps): Promise<Language> {
  const { lang } = await params
  const language = routeLanguages.find((candidate) => candidate === lang)
  if (lang !== undefined && language === undefined) {
    throw new Error(`The landing has no language ${lang}.`)
  }
  return language ?? "cs"
}

/** The guide a help guide route's address names (landing/0018). */
export async function routeHelpSlug({
  params,
}: LandingRouteProps): Promise<HelpSlug> {
  const { slug = "" } = await params
  if (!isHelpSlug(slug)) throw new Error(`The help center has no ${slug}.`)
  return slug
}

/** The help guide routes' slugs, Finito's only. */
export const generateHelpSlugParams = () => helpSlugs.map((slug) => ({ slug }))
