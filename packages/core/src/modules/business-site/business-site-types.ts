import { createIdFromString, err, id, ok, type Result } from "@evolu/common"
import { z } from "zod"
import { jsonCodec, standardSchemaToZod } from "../../zod-utils.ts"

export const BusinessSiteConnectionIdRaw = id("BusinessSiteConnection")
export const BusinessSiteConnectionId = standardSchemaToZod(
  BusinessSiteConnectionIdRaw
)
export type BusinessSiteConnectionId = typeof BusinessSiteConnectionIdRaw.Output

/**
 * A connection's row id, derived from the site's URL, so two devices that
 * pair the same site write one row.
 */
export const businessSiteConnectionId = (url: string) =>
  createIdFromString<"BusinessSiteConnection">(url)

/**
 * A connection's form values by field key, as the merchant last saved them:
 * a text, a switch, a select's value, or an offer field's `OfferId`. The site
 * gets them composed (`composeSiteContent`), never as they are stored.
 */
export const BusinessSiteValuesSchema = z.record(
  z.string(),
  z.union([z.string(), z.boolean(), z.null()])
)
export type BusinessSiteValues = z.output<typeof BusinessSiteValuesSchema>

/** The values in the connection's `valuesJson` column. */
export const BusinessSiteValuesJson = jsonCodec(BusinessSiteValuesSchema)

/**
 * Slugs no business site may take: finito.fit's own subdomains, which a
 * site's `<slug>.finito.fit` would collide with once slugs get a host of their
 * own, and the sites host's own paths (`api`).
 */
export const reservedSiteSlugs: ReadonlySet<string> = new Set([
  "app",
  "www",
  "api",
  "sites",
  "products",
  "edge",
  "live-relay",
  "mail",
  "admin",
  "finito",
  "payky",
  "support",
  "help",
  "status",
  "blog",
  "docs",
  "static",
  "assets",
  "cdn",
])

/**
 * A site's address, which the admin sets when creating it
 * (business-site/0008), served at `sites.finito.fit/<slug>`
 * (business-site/0011): a DNS label of 3–63 lowercase letters, digits and
 * inner hyphens, so it can become `<slug>.finito.fit`. Hyphens in the third
 * and fourth place are refused too: DNS reserves them for encoded labels
 * (`xn--`), which a browser shows as other letters, so a slug could imitate
 * another name. The format only: whether a slug is reserved is asked where
 * it is created or served (`validateSiteSlug`), so a reserved list that
 * grows still reads the sites created before it and answers `reserved` for
 * them.
 */
export const SiteSlugSchema = z
  .string()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/u)
  .refine((value) => value.slice(2, 4) !== "--")
  .brand<"SiteSlug">()
export type SiteSlug = z.output<typeof SiteSlugSchema>

export type SiteSlugRejection = "invalid" | "reserved"

/** Why a slug cannot be a site's, the same answers the admin API gives. */
export const validateSiteSlug = (
  value: string
): Result<SiteSlug, SiteSlugRejection> => {
  const slug = SiteSlugSchema.safeParse(value)
  if (!slug.success) return err("invalid")
  return reservedSiteSlugs.has(slug.data) ? err("reserved") : ok(slug.data)
}
