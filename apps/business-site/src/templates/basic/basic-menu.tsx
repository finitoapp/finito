import {
  type PublicOffer,
  shownPublicOffer,
} from "@payky/core/integrations/business-site/site-template-contract"
import {
  libraryImageUrl,
  type ProductLibrary,
} from "@payky/core/integrations/product-library/product-library-client"
import { findLibraryProduct } from "@payky/core/integrations/product-library/product-library-utils"
import {
  currencyFractionDigits,
  minorUnitsToDecimalString,
} from "@payky/core/modules/shared/money"
import Link from "next/link"
import { notFound } from "next/navigation"
import { loadSiteDeps } from "../../server/site-deps"
import { siteHref } from "../../server/site-host"
import { offerValue, type SitePageProps, textValue } from "../site-template"
import { BasicMain, MadeWithFinito } from "./basic-shared"

type PublicOfferLine = PublicOffer["sections"][number]["lines"][number]

/** The page's fixed copy, Czech like the home page's. */
const labels = {
  menu: "Nabídka",
  unavailable: "Nabídka teď není k dispozici.",
  soldOut: "vyprodáno",
  from: "od",
  to: "do",
} as const satisfies Record<string, string>

/** A line's picture as `<img>` takes it: every published size, the smallest as `src`. */
interface Picture {
  readonly src: string
  readonly srcSet: string
}

/** A line's picture by its library product, or none. */
type PictureOf = (libraryProductId: string | null) => Picture | undefined

/**
 * Pictures resolved through the loaded library, as Finito resolves an
 * item's (catalog/0006), in every size it publishes, so the browser takes
 * the one its slot and screen need: none for a line without a library
 * product, one the library does not know or has no picture for, or with no
 * library loaded.
 */
const libraryPicture =
  (library: ProductLibrary | undefined, baseUrl: string): PictureOf =>
  (libraryProductId) => {
    if (library === undefined || libraryProductId === null) return undefined
    const product = findLibraryProduct(library, libraryProductId)
    if (product === undefined || product.image === null) return undefined
    const { image } = product
    const sources = library.imageSizes
      .toSorted((a, b) => a - b)
      .flatMap((size) => {
        const url = libraryImageUrl({
          baseUrl,
          imageSizes: [size],
          image,
          size,
        })
        return url === undefined ? [] : [{ url, size }]
      })
    const [smallest] = sources
    if (smallest === undefined) return undefined
    return {
      src: smallest.url,
      srcSet: sources.map(({ url, size }) => `${url} ${size}w`).join(", "),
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

/**
 * A line as a delivery app lists a dish: name, description and price on the
 * left, its library picture large on the right when it has one (offer/0005).
 * A sold-out line stays, greyed, with its price struck through.
 */
const OfferLine = ({
  line,
  pictureOf,
}: {
  readonly line: PublicOfferLine
  readonly pictureOf: PictureOf
}) => {
  const picture = pictureOf(line.libraryProductId)
  const soldOut = line.availability === "soldOut"
  return (
    <li className="flex items-start gap-4 py-5 sm:gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={`text-pretty font-bold text-[1.0625rem] leading-snug sm:text-lg${soldOut ? " text-muted-foreground" : ""}`}
        >
          {line.name}
        </span>
        {line.description !== null && (
          <span className="mt-1 line-clamp-3 whitespace-pre-line text-[0.9375rem] text-muted-foreground leading-relaxed">
            {line.description}
          </span>
        )}
        <span className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`font-semibold tabular-nums${soldOut ? " text-muted-foreground line-through" : ""}`}
          >
            {formatPrice(line)}
          </span>
          {soldOut && (
            <span className="rounded-full bg-card px-2.5 py-0.5 font-semibold text-muted-foreground text-xs">
              {labels.soldOut}
            </span>
          )}
        </span>
      </div>
      {picture !== undefined && (
        // biome-ignore lint/performance/noImgElement: the library publishes each picture sized and content-addressed, so next/image's optimizer would only fetch it twice.
        <img
          className={`size-28 shrink-0 rounded-2xl bg-card object-cover sm:size-40${soldOut ? " opacity-50 grayscale" : ""}`}
          src={picture.src}
          srcSet={picture.srcSet}
          sizes="(min-width: 640px) 160px, 112px"
          alt=""
          width={160}
          height={160}
          loading="lazy"
          decoding="async"
        />
      )}
    </li>
  )
}

const Offer = ({
  offer,
  pictureOf,
}: {
  readonly offer: PublicOffer
  readonly pictureOf: PictureOf
}) => {
  const validity = formatValidity(offer)
  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-3">
        <h2 className="text-balance font-extrabold text-3xl tracking-tight sm:text-4xl">
          {offer.name}
        </h2>
        {validity !== null && (
          <p className="rounded-full bg-card px-3 py-1 font-semibold text-muted-foreground text-sm tabular-nums">
            {validity}
          </p>
        )}
      </div>
      {offer.sections.map((section, sectionIndex) => (
        <section
          className="flex flex-col"
          // biome-ignore lint/suspicious/noArrayIndexKey: a pushed offer has no ids, and the page never reorders it.
          key={sectionIndex}
        >
          <h3 className="flex items-center gap-3 font-bold text-ink text-xs uppercase tracking-[0.14em]">
            {section.name}
            <span aria-hidden className="h-px flex-1 bg-card" />
          </h3>
          <ul className="flex flex-col divide-y divide-card">
            {section.lines.map((line, lineIndex) => (
              <OfferLine
                // biome-ignore lint/suspicious/noArrayIndexKey: as the sections' above.
                key={lineIndex}
                line={line}
                pictureOf={pictureOf}
              />
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}

/**
 * The menu page: the offer the `menu` field holds while it is live
 * (`shownPublicOffer`), else a note, never a 404, so the site's link keeps
 * working between two lunch menus; a 404 only while no offer is chosen. A
 * failed library load only leaves the lines without pictures (offer/0005).
 */
export const BasicMenu = async ({ slug, values }: SitePageProps) => {
  const menu = offerValue(values, "menu")
  if (menu === null) notFound()
  const offer = shownPublicOffer(menu, Date.now())
  const name = textValue(values, "name") ?? slug

  const deps = loadSiteDeps()
  const library = offer === null ? null : await deps.loadProductLibrary()
  const pictureOf = libraryPicture(
    library?.ok === true ? library.value : undefined,
    deps.productLibraryBaseUrl
  )

  return (
    <BasicMain
      className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-14 px-5 py-12 sm:px-8 sm:py-20"
      values={values}
    >
      <header className="flex flex-col gap-3">
        <p className="font-semibold text-muted-foreground text-sm uppercase tracking-[0.14em]">
          {name}
        </p>
        <h1 className="font-extrabold text-5xl tracking-tighter sm:text-6xl">
          {labels.menu}
        </h1>
      </header>

      {offer === null ? (
        <p className="rounded-2xl bg-card px-5 py-4 text-lg">
          {labels.unavailable}
        </p>
      ) : (
        <Offer offer={offer} pictureOf={pictureOf} />
      )}

      <footer className="mt-auto flex flex-wrap gap-3">
        <Link
          className="inline-flex rounded-full bg-card px-4 py-2 font-semibold text-sm"
          href={siteHref(slug)}
        >
          <span aria-hidden>←&nbsp;</span>
          {name}
        </Link>
        <MadeWithFinito />
      </footer>
    </BasicMain>
  )
}
