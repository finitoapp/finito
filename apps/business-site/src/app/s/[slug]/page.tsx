import { decodeLinkedOfferOwner } from "@payky/core/modules/business-site/business-site-utils"
import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import {
  loadPublishedSite,
  type PublishedSite,
} from "../../../server/published-site"
import { finitoUrl, siteMenuHref, siteUrl } from "../../../server/site-host"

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
  menu: "Nabídka",
  madeWith: "Vytvořeno ve Finitu",
} as const satisfies Record<string, string>

interface SitePageProps {
  readonly params: Promise<{ readonly slug: string }>
}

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

const pillClass =
  "inline-flex rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm"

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
        {decodeLinkedOfferOwner(site.offerOwner) !== null && (
          <nav>
            <Link className={pillClass} href={siteMenuHref(slug)}>
              {labels.menu}
            </Link>
          </nav>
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
        <a className={pillClass} href={finitoUrl}>
          {labels.madeWith}
        </a>
      </footer>
    </main>
  )
}
