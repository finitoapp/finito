import type { Language, TranslationKey } from "@/i18n/resources.ts"
import { landingSite } from "./landing-site.ts"
import { createLandingResources } from "./landing-sites.ts"

/**
 * The copy as this landing reads it (landing/0013). Server-side only: a page
 * translates while it is prerendered, and a client component gets the few
 * strings it shows as props (`client-boundary.test.ts`).
 */
export const landingResources = createLandingResources(landingSite)

export type LandingT = (key: TranslationKey) => string

/**
 * The landing's copy in `language`, the language of the page's address
 * (landing/0002), kept apart from the app's: a visitor comparing the page in
 * two languages must not switch the app set up on the same device.
 */
export const landingT =
  (language: Language): LandingT =>
  (key) =>
    landingResources[language][key]

/** The copy under `prefix`, for a client component that shows all of it. */
export type LandingCopy<Prefix extends string> = Readonly<
  Record<Extract<TranslationKey, `${Prefix}${string}`>, string>
>

/** The keys under `prefix` in `language`, as a client component takes them. */
export const landingCopy = <Prefix extends string>(
  language: Language,
  prefix: Prefix
): LandingCopy<Prefix> =>
  Object.fromEntries(
    Object.entries(landingResources[language]).filter(([key]) =>
      key.startsWith(prefix)
    )
  ) as LandingCopy<Prefix>
