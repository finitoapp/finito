import { sqliteTrue } from "@evolu/common"
import type { BusinessSiteRow } from "@payky/core/modules/business-site/business-site"
import {
  type SiteSlug,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"
import { notFound } from "next/navigation"
import { cache } from "react"
import { loadSiteDeps } from "./site-deps"

export interface PublishedSite {
  /** The address served, which the registry decides; the row may name a newer one. */
  readonly slug: SiteSlug
  readonly site: BusinessSiteRow
}

/**
 * The published site at a slug, or `notFound()` when the registry serves no
 * owner there (`findServedOwner`), the owner holds no row or the row is
 * unpublished. The registry decides the address and the row the content:
 * after a slug change the old address keeps serving until the new slug is
 * registered. A read that fails throws instead: during a rebuild, Next then
 * keeps serving the last good page, so a relay outage never blanks a site.
 * `cache` shares one read between the metadata and the page.
 */
export const loadPublishedSite = cache(
  async (address: string): Promise<PublishedSite> => {
    const slug = validateSiteSlug(address)
    if (!slug.ok) notFound()
    const deps = loadSiteDeps()
    const owner = await deps.registry.findServedOwner(slug.value)
    if (owner === null) notFound()

    const read = await deps.readSite(owner)
    if (!read.ok)
      throw new Error(`Business site ${address} could not be read.`, {
        cause: read.error,
      })
    const site = read.value
    if (site === null || site.published !== sqliteTrue) notFound()
    return { slug: slug.value, site }
  }
)
