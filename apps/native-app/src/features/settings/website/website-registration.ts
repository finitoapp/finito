import type { SiteSlugAvailability } from "@payky/core/integrations/business-site/business-site-contract"
import {
  type SiteSlugRejection,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"
import { nativeEnv } from "../../../core/native-env.ts"

/**
 * The page a slug is served at, before the site answers with its own `url`:
 * a path on the sites host, `https://sites.finito.fit/<slug>`
 * (business-site/0006).
 */
export const siteUrl = (slug: string): string =>
  `${nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL}/${slug}`

export type SlugFieldStatus =
  | "empty"
  | "own"
  | "checking"
  | "unchecked"
  | SiteSlugRejection
  | SiteSlugAvailability["status"]

/**
 * What the slug field shows: a local refusal first, the saved slug as the
 * merchant's own (the site answers `taken` for it), then the site's answer.
 */
export const slugFieldStatus = ({
  slug,
  savedSlug,
  availability,
}: {
  readonly slug: string
  readonly savedSlug: string | null
  /** The site's answer about `slug`: `undefined` while it is asked, `null` when it could not be. */
  readonly availability: SiteSlugAvailability["status"] | null | undefined
}): SlugFieldStatus => {
  if (slug === "") return "empty"
  const valid = validateSiteSlug(slug)
  if (!valid.ok) return valid.error
  if (slug === savedSlug) return "own"
  if (availability === undefined) return "checking"
  return availability ?? "unchecked"
}

/** A slug the site will try to register; an unanswered check leaves it to the registration. */
export const isSaveableSlug = (status: SlugFieldStatus): boolean =>
  status === "own" || status === "available" || status === "unchecked"
