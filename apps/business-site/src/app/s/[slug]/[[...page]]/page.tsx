import { validateSiteSlug } from "@payky/core/modules/business-site/business-site-types"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { loadSiteDeps } from "../../../../server/site-deps"
import { sitePageUrl } from "../../../../server/site-host"
import { textValue } from "../../../../templates/site-template"
import { templates } from "../../../../templates/templates"

// Built on the first visit to an address, then rebuilt at most once a minute
// while people visit it, and at once when a push is accepted. The proxy
// rewrites the public `sites.finito.fit/<slug>[/<page>]` here
// (business-site/0011).
export const revalidate = 60
export const dynamicParams = true
export const generateStaticParams = (): {
  slug: string
  page?: string[]
}[] => []

interface SitePageProps {
  readonly params: Promise<{
    readonly slug: string
    readonly page?: ReadonlyArray<string>
  }>
}

/**
 * The page of a published site at an address, or `notFound()` when no site
 * holds the slug, it is taken down, it holds no push or an unpublished one,
 * or its template has no such page. A store that fails to answer throws
 * instead: during a rebuild, Next then keeps serving the last good page.
 * `cache` shares one read between the metadata and the page.
 */
const loadSitePage = cache(async (address: string, path: string) => {
  const slug = validateSiteSlug(address)
  if (!slug.ok) notFound()
  const { store } = loadSiteDeps()
  if (store === null) throw new Error("No business site store is configured.")
  const [site, blocked, stored] = await Promise.all([
    store.readSite(slug.value),
    store.isBlocked(slug.value),
    store.readContent(slug.value),
  ])
  if (site === null || blocked || stored === null || !stored.content.published)
    notFound()

  const { pages } = templates[site.template]
  const Page = Object.hasOwn(pages, path) ? pages[path] : undefined
  if (Page === undefined) notFound()
  return { slug: slug.value, page: path, values: stored.content.values, Page }
})

const load = async ({ params }: SitePageProps) => {
  const { slug, page = [] } = await params
  return loadSitePage(slug, page.join("/"))
}

export const generateMetadata = async (
  props: SitePageProps
): Promise<Metadata> => {
  const { slug, page, values } = await load(props)
  return {
    title: textValue(values, "name") ?? slug,
    description:
      textValue(values, "tagline") ?? textValue(values, "about") ?? undefined,
    alternates: { canonical: sitePageUrl(slug, page) },
  }
}

export default async function SitePage(props: SitePageProps) {
  const { slug, values, Page } = await load(props)
  return await Page({ slug, values })
}
