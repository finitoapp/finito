import { sqliteTrue } from "@evolu/common"
import type { BusinessSiteRow } from "@payky/core/modules/business-site/business-site"
import {
  type SiteSlug,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache, type ReactNode } from "react"
import { loadSiteDeps } from "../../../server/site-deps"
import { finitoUrl, siteUrl } from "../../../server/site-host"

// Built on the first visit to an address, then rebuilt at most once a minute
// while people visit it; no build syncs any owner. The proxy rewrites the
// public `sites.finito.fit/<slug>` here (business-site/0006).
export const revalidate = 60
export const dynamicParams = true
export const generateStaticParams = (): { slug: string }[] => []

/** The page's fixed copy, Czech until a site has a language of its own. */
const labels = {
  address: "Adresa",
  phone: "Telefon",
  email: "E-mail",
  openingHours: "Otevírací doba",
  madeWith: "Vytvořeno ve Finitu",
} as const satisfies Record<string, string>

interface SitePageProps {
  readonly params: Promise<{ readonly slug: string }>
}

interface PublishedSite {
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
const loadPublishedSite = cache(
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

export const generateMetadata = async ({
  params,
}: SitePageProps): Promise<Metadata> => {
  const { slug, site } = await loadPublishedSite((await params).slug)
  return {
    title: site.name ?? slug,
    description: site.description ?? undefined,
    alternates: { canonical: siteUrl(slug) },
  }
}

/**
 * schema.org's `LocalBusiness`. Opening hours stay out: schema.org wants
 * `Mo-Fr 08:00-18:00`, and the merchant's are free text.
 */
const localBusinessJson = ({ slug, site }: PublishedSite): string =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.name ?? slug,
    url: siteUrl(slug),
    description: site.description ?? undefined,
    address: site.address ?? undefined,
    telephone: site.phone ?? undefined,
    email: site.email ?? undefined,
  })
    // A `</script>` in the merchant's text would end the script element.
    .replaceAll("<", "\\u003c")

const linkClass =
  "font-semibold underline decoration-ink decoration-2 underline-offset-4"

const Detail = ({
  label,
  children,
}: {
  readonly label: string
  readonly children: ReactNode
}) => (
  <div className="rounded-2xl bg-card px-5 py-4">
    <dt className="font-semibold text-muted-foreground text-sm">{label}</dt>
    <dd className="mt-1 whitespace-pre-line text-lg">{children}</dd>
  </div>
)

export default async function SitePage({ params }: SitePageProps) {
  const published = await loadPublishedSite((await params).slug)
  const { slug, site } = published
  const phoneNumber = site.phone?.replaceAll(/[^+\d]/gu, "") ?? ""

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-10 px-4 py-12 sm:px-6 sm:py-20">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON with every `<` escaped, never the merchant's HTML.
        dangerouslySetInnerHTML={{ __html: localBusinessJson(published) }}
      />
      <header className="flex flex-col gap-4">
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-primary" />
        <h1 className="font-bold text-4xl tracking-tight sm:text-5xl">
          {site.name ?? slug}
        </h1>
        {site.description !== null && (
          <p className="whitespace-pre-line text-lg text-muted-foreground">
            {site.description}
          </p>
        )}
      </header>

      <dl className="flex flex-col gap-3">
        {site.address !== null && (
          <Detail label={labels.address}>
            <a
              className={linkClass}
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`}
              rel="noopener"
              target="_blank"
            >
              {site.address}
            </a>
          </Detail>
        )}
        {site.phone !== null && (
          <Detail label={labels.phone}>
            {phoneNumber === "" ? (
              site.phone
            ) : (
              <a className={linkClass} href={`tel:${phoneNumber}`}>
                {site.phone}
              </a>
            )}
          </Detail>
        )}
        {site.email !== null && (
          <Detail label={labels.email}>
            <a className={linkClass} href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </Detail>
        )}
        {site.openingHours !== null && (
          <Detail label={labels.openingHours}>{site.openingHours}</Detail>
        )}
      </dl>

      <footer className="mt-auto">
        <a
          className="inline-flex rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm"
          href={finitoUrl}
        >
          {labels.madeWith}
        </a>
      </footer>
    </main>
  )
}
