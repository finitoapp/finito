import type {
  PublicOffer,
  PublicOpeningHours,
  SiteFieldValue,
  SiteTemplateManifest,
} from "@payky/core/integrations/business-site/site-template-contract"
import type { SiteSlug } from "@payky/core/modules/business-site/business-site-types"
import type { ReactNode } from "react"
import { z } from "zod"

/** The templates the site has, each a key of `templates`. */
export const SiteTemplateNameSchema = z.enum(["basic"])
export type SiteTemplateName = z.output<typeof SiteTemplateNameSchema>

/** A site's pushed values, by field key, as its last accepted push holds them. */
export type SiteValues = Readonly<Record<string, SiteFieldValue>>

export interface SitePageProps {
  readonly slug: SiteSlug
  readonly values: SiteValues
}

/**
 * One page of a template: a server component, called by the site's route
 * (`app/s/[slug]/[[...page]]/page.tsx`) only while the site is published.
 * It may call `notFound()`, as the menu page does without a menu.
 */
export type SitePage = (props: SitePageProps) => ReactNode | Promise<ReactNode>

/**
 * A page layout and what it asks Finito for. Its pages are keyed by their
 * path under the site: `""` the home page, else one lowercase word, never
 * `api`, which `routeSiteRequest` sends to the site API.
 */
export interface SiteTemplate {
  readonly manifest: SiteTemplateManifest
  readonly pages: Readonly<Record<string, SitePage>>
}

/*
 * A template reads its values through these: each answers null for a
 * missing value, and for a value of another kind, as a push made for an
 * older manifest may hold. The site validated every push against the
 * manifest (`siteContentSchema`), so they only narrow.
 */

/** A text, URL, email, phone or select value, null when blank. */
export const textValue = (values: SiteValues, key: string): string | null => {
  const value = values[key]
  return typeof value === "string" && value.trim() !== "" ? value : null
}

export const booleanValue = (
  values: SiteValues,
  key: string
): boolean | null => {
  const value = values[key]
  return typeof value === "boolean" ? value : null
}

export const offerValue = (
  values: SiteValues,
  key: string
): PublicOffer | null => {
  const value = values[key]
  return typeof value === "object" && value !== null && "sections" in value
    ? value
    : null
}

export const openingHoursValue = (
  values: SiteValues,
  key: string
): PublicOpeningHours | null => {
  const value = values[key]
  return typeof value === "object" && value !== null && "week" in value
    ? value
    : null
}
