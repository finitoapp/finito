import { decodeLinkedOfferOwner } from "@payky/core/modules/business-site/business-site-utils"
import {
  type PublicOffer,
  type PublicOfferLine,
  toPublicOffers,
} from "@payky/core/modules/offer/offer-utils"
import {
  currencyFractionDigits,
  minorUnitsToDecimalString,
} from "@payky/core/modules/shared/money"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { loadPublishedSite } from "../../../../server/published-site"
import { loadSiteDeps } from "../../../../server/site-deps"
import { finitoUrl, siteMenuUrl, siteUrl } from "../../../../server/site-host"

// Built and rebuilt like the site page, which the proxy rewrites
// `sites.finito.fit/<slug>/menu` beside.
export const revalidate = 60
export const dynamicParams = true
export const generateStaticParams = (): { slug: string }[] => []

/** The page's fixed copy, Czech like the site page's. */
const labels = {
  menu: "Nabídka",
  unavailable: "Nabídka teď není k dispozici.",
  soldOut: "vyprodáno",
  from: "od",
  to: "do",
  madeWith: "Vytvořeno ve Finitu",
} as const satisfies Record<string, string>

interface MenuPageProps {
  readonly params: Promise<{ readonly slug: string }>
}

/**
 * The published site at a slug with the offers live now, or `notFound()`
 * when no site is served there or its row links no offer owner. No live
 * offer is an empty list, never a 404, so the site's link keeps working
 * between two lunch menus. A failed read throws, so ISR keeps the last good
 * page. `cache` shares one read between the metadata and the page.
 */
const loadMenu = cache(async (address: string) => {
  const published = await loadPublishedSite(address)
  const offerOwner = decodeLinkedOfferOwner(published.site.offerOwner)
  if (offerOwner === null) notFound()

  const read = await loadSiteDeps().readOffers(offerOwner)
  if (!read.ok)
    throw new Error(`Offers of ${address} could not be read.`, {
      cause: read.error,
    })
  return { ...published, offers: toPublicOffers(read.value, Date.now()) }
})

export const generateMetadata = async ({
  params,
}: MenuPageProps): Promise<Metadata> => {
  const { slug, site } = await loadMenu((await params).slug)
  return {
    title: `${labels.menu} – ${site.name ?? slug}`,
    alternates: { canonical: siteMenuUrl(slug) },
  }
}

/** Day and time in Prague, where the merchant set them (no timezone per account yet). */
const validityFormat = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

/** "2. 12. 11:00–14:00", "od 2. 12. 11:00", "do …", or null when open-ended. */
const formatValidity = ({ validFrom, validTo }: PublicOffer): string | null => {
  // `formatRange` writes one day once and adds the year only across years.
  if (validFrom !== null && validTo !== null)
    return validityFormat.formatRange(validFrom, validTo)
  if (validFrom !== null)
    return `${labels.from} ${validityFormat.format(validFrom)}`
  if (validTo !== null) return `${labels.to} ${validityFormat.format(validTo)}`
  return null
}

const formatPrice = ({ currency, unitAmount }: PublicOfferLine): string => {
  const decimal = minorUnitsToDecimalString({ value: unitAmount, currency })
  return new Intl.NumberFormat("cs-CZ", {
    style: "currency",
    currency,
    // A whole price reads "149 Kč", as Finito writes it; else "149,50 Kč".
    minimumFractionDigits: decimal.includes(".")
      ? currencyFractionDigits[currency]
      : 0,
  }).format(Number(decimal))
}

const pillClass =
  "inline-flex rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm"

const OfferLine = ({ line }: { readonly line: PublicOfferLine }) => (
  <li
    className={`flex items-baseline justify-between gap-4 rounded-2xl bg-card px-5 py-4${line.soldOut ? " text-muted-foreground" : ""}`}
  >
    <div className="flex flex-col gap-1">
      <span
        className={`font-semibold text-lg${line.soldOut ? " line-through" : ""}`}
      >
        {line.name}
      </span>
      {line.description !== null && (
        <span className="whitespace-pre-line text-muted-foreground">
          {line.description}
        </span>
      )}
      {line.soldOut && <span className="text-sm">{labels.soldOut}</span>}
    </div>
    <span
      className={`shrink-0 font-semibold text-lg tabular-nums${line.soldOut ? " line-through" : ""}`}
    >
      {formatPrice(line)}
    </span>
  </li>
)

const Offer = ({ offer }: { readonly offer: PublicOffer }) => {
  const validity = formatValidity(offer)
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-bold text-2xl tracking-tight sm:text-3xl">
          {offer.name}
        </h2>
        {validity !== null && (
          <p className="text-lg text-muted-foreground">{validity}</p>
        )}
      </div>
      {offer.sections.map((section) => (
        <section className="flex flex-col gap-3" key={section.id}>
          <h3 className="font-semibold text-ink text-sm uppercase tracking-wide">
            {section.name}
          </h3>
          <ul className="flex flex-col gap-2">
            {section.lines.map((line) => (
              <OfferLine key={line.id} line={line} />
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}

export default async function MenuPage({ params }: MenuPageProps) {
  const { slug, site, offers } = await loadMenu((await params).slug)

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-10 px-4 py-12 sm:px-6 sm:py-20">
      <header className="flex flex-col gap-4">
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-primary" />
        <p className="font-semibold text-lg text-muted-foreground">
          {site.name ?? slug}
        </p>
        <h1 className="font-bold text-4xl tracking-tight sm:text-5xl">
          {labels.menu}
        </h1>
      </header>

      {offers.length === 0 ? (
        <p className="rounded-2xl bg-card px-5 py-4 text-lg">
          {labels.unavailable}
        </p>
      ) : (
        offers.map((offer) => <Offer key={offer.id} offer={offer} />)
      )}

      <footer className="mt-auto flex flex-wrap gap-3">
        <a
          className="inline-flex rounded-full bg-card px-4 py-2 font-semibold text-sm"
          href={siteUrl(slug)}
        >
          <span aria-hidden>←&nbsp;</span>
          {site.name ?? slug}
        </a>
        <a className={pillClass} href={finitoUrl}>
          {labels.madeWith}
        </a>
      </footer>
    </main>
  )
}
