import { createIdFromString, err, id, ok, type Result } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const BusinessSiteIdRaw = id("BusinessSite")
export const BusinessSiteId = standardSchemaToZod(BusinessSiteIdRaw)
export type BusinessSiteId = typeof BusinessSiteIdRaw.Output

/**
 * The one `businessSite` row of a site owner. A constant, like
 * `legalEntityId`: Evolu keys a row by its owner and id together, so the rows
 * of two site owners never meet even in one database.
 */
export const businessSiteId = createIdFromString<"BusinessSite">(
  "payky-business-site"
)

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
 * The address the merchant picks, served at `sites.finito.fit/<slug>`
 * (business-site/0006), as the row holds it: a DNS label of 3–63 lowercase
 * letters, digits and inner hyphens, so it can become `<slug>.finito.fit`.
 * Hyphens in the third and fourth place are refused too: DNS reserves them
 * for encoded labels (`xn--`), which a browser shows as other letters, so a
 * slug could imitate another name. The format only: whether a slug is
 * reserved is asked where it is claimed or served (`validateSiteSlug`), so a
 * reserved list that grows still reads the rows written before it and
 * answers `reserved` for them.
 */
export const SiteSlugSchema = z
  .string()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/u)
  .refine((value) => value.slice(2, 4) !== "--")
  .brand<"SiteSlug">()
export type SiteSlug = z.output<typeof SiteSlugSchema>

export type SiteSlugRejection = "invalid" | "reserved"

/** Why a slug cannot be a site's, the same answers the registration gives. */
export const validateSiteSlug = (
  value: string
): Result<SiteSlug, SiteSlugRejection> => {
  const slug = SiteSlugSchema.safeParse(value)
  if (!slug.success) return err("invalid")
  return reservedSiteSlugs.has(slug.data) ? err("reserved") : ok(slug.data)
}
