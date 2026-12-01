import { tz } from "@date-fns/tz"
import type { PublicOpeningHours } from "@payky/core/integrations/business-site/site-template-contract"
import { openingHoursOn } from "@payky/core/modules/opening-hours/opening-hours-utils"
import { DateStringSchema } from "@payky/core/modules/shared/schema"
import { addDays, format } from "date-fns"
import Link from "next/link"
import type { ReactNode } from "react"
import { siteHref, siteUrl } from "../../server/site-host"
import {
  booleanValue,
  offerValue,
  openingHoursValue,
  type SitePageProps,
  textValue,
} from "../site-template"
import { BasicMain, MadeWithFinito, pillClass } from "./basic-shared"

/** The page's fixed copy, Czech until a site has a language of its own. */
const labels = {
  address: "Adresa",
  phone: "Telefon",
  email: "E-mail",
  openingHours: "Otevírací doba",
  closed: "Zavřeno",
  publicHoliday: "Státní svátek",
  menu: "Nabídka",
} as const satisfies Record<string, string>

/** Where the hours are kept (no timezone per account yet), as the menu's validity. */
const prague = tz("Europe/Prague")

const dayFormat = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  weekday: "long",
  day: "numeric",
  month: "numeric",
})

interface ShownDay {
  readonly date: string
  readonly label: string
  readonly hours: string
  readonly note: string | null
}

/**
 * Today and the six days after it in Prague, each as `openingHoursOn` gives
 * it: its intervals or closed, with the exception's note or the public
 * holiday that sets it.
 */
const nextSevenDays = (
  hours: PublicOpeningHours,
  now: number
): ReadonlyArray<ShownDay> =>
  Array.from({ length: 7 }, (_, index) => {
    const date = addDays(now, index, { in: prague })
    const dateString = DateStringSchema.parse(
      format(date, "yyyy-MM-dd", { in: prague })
    )
    const day = openingHoursOn(dateString, hours)
    return {
      date: dateString,
      label: dayFormat.format(date),
      hours:
        day.intervals.length === 0
          ? labels.closed
          : day.intervals
              .map(({ opens, closes }) => `${opens}–${closes}`)
              .join(", "),
      note:
        day.source === "exception"
          ? day.note
          : day.source === "publicHoliday"
            ? labels.publicHoliday
            : null,
    }
  })

/** A link the merchant gave, only over http(s). */
const httpUrl = (value: string | null): string | null =>
  value !== null && /^https?:\/\//u.test(value) ? value : null

/**
 * schema.org's `LocalBusiness`, with every `<` escaped: a `</script>` in
 * the merchant's text would end the script element.
 */
const localBusinessJson = (business: Record<string, unknown>): string =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    ...business,
  }).replaceAll("<", "\\u003c")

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

const OpeningHours = ({ days }: { readonly days: ReadonlyArray<ShownDay> }) => (
  <ul className="flex flex-col gap-1.5 whitespace-normal">
    {days.map((day, index) => (
      <li
        aria-current={index === 0 ? "date" : undefined}
        className={`flex flex-wrap justify-between gap-x-4${index === 0 ? " font-bold" : ""}`}
        key={day.date}
      >
        <span>{day.label}</span>
        <span className="tabular-nums">{day.hours}</span>
        {day.note !== null && (
          <span className="w-full font-normal text-base text-muted-foreground">
            {day.note}
          </span>
        )}
      </li>
    ))}
  </ul>
)

/** The home page: the business's card, its hours, and a link to its menu. */
export const BasicHome = ({ slug, values }: SitePageProps) => {
  const name = textValue(values, "name") ?? slug
  const tagline = textValue(values, "tagline")
  const about = textValue(values, "about")
  const address = textValue(values, "address")
  const phone = textValue(values, "phone")
  const email = textValue(values, "email")
  const instagram = httpUrl(textValue(values, "instagram"))
  const facebook = httpUrl(textValue(values, "facebook"))
  const hours = openingHoursValue(values, "hours")
  const phoneNumber = phone?.replaceAll(/[^+\d]/gu, "") ?? ""

  return (
    <BasicMain
      className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-10 px-4 py-12 sm:px-6 sm:py-20"
      values={values}
    >
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON with every `<` escaped, never the merchant's HTML.
        dangerouslySetInnerHTML={{
          __html: localBusinessJson({
            name,
            url: siteUrl(slug),
            description: about ?? tagline ?? undefined,
            address: address ?? undefined,
            telephone: phone ?? undefined,
            email: email ?? undefined,
            sameAs: [instagram, facebook].filter((url) => url !== null),
          }),
        }}
      />
      <header className="flex flex-col gap-4">
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-primary" />
        <h1 className="font-bold text-4xl tracking-tight sm:text-5xl">
          {name}
        </h1>
        {tagline !== null && (
          <p className="font-semibold text-muted-foreground text-xl">
            {tagline}
          </p>
        )}
        {about !== null && (
          <p className="whitespace-pre-line text-lg text-muted-foreground">
            {about}
          </p>
        )}
        {offerValue(values, "menu") !== null && (
          <nav>
            <Link className={pillClass} href={siteHref(slug, "menu")}>
              {labels.menu}
            </Link>
          </nav>
        )}
      </header>

      <dl className="flex flex-col gap-3">
        {address !== null && (
          <Detail label={labels.address}>
            {booleanValue(values, "showMap") === false ? (
              address
            ) : (
              <a
                className={linkClass}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                rel="noopener"
                target="_blank"
              >
                {address}
              </a>
            )}
          </Detail>
        )}
        {phone !== null && (
          <Detail label={labels.phone}>
            {phoneNumber === "" ? (
              phone
            ) : (
              <a className={linkClass} href={`tel:${phoneNumber}`}>
                {phone}
              </a>
            )}
          </Detail>
        )}
        {email !== null && (
          <Detail label={labels.email}>
            <a className={linkClass} href={`mailto:${email}`}>
              {email}
            </a>
          </Detail>
        )}
        {hours !== null && (
          <Detail label={labels.openingHours}>
            <OpeningHours days={nextSevenDays(hours, Date.now())} />
          </Detail>
        )}
      </dl>

      <footer className="mt-auto flex flex-wrap gap-3">
        {instagram !== null && (
          <a
            className="inline-flex rounded-full bg-card px-4 py-2 font-semibold text-sm"
            href={instagram}
            rel="noopener"
            target="_blank"
          >
            Instagram
          </a>
        )}
        {facebook !== null && (
          <a
            className="inline-flex rounded-full bg-card px-4 py-2 font-semibold text-sm"
            href={facebook}
            rel="noopener"
            target="_blank"
          >
            Facebook
          </a>
        )}
        <MadeWithFinito />
      </footer>
    </BasicMain>
  )
}
