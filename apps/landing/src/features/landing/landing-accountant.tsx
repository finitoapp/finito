import "@/features/landing/landing-scenes.css"

import {
  ArrowRightIcon,
  CalendarDaysIcon,
  FileSpreadsheetIcon,
  type LucideIcon,
  MousePointer2Icon,
  ReceiptTextIcon,
  SendIcon,
} from "lucide-react"
import type { StaticImageData } from "next/image"
import { landingT } from "@/core/landing-copy.ts"
import { documentPaths } from "@/core/landing-documents.ts"
import { Reveal, Scene } from "@/features/landing/landing-effects.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import {
  accountingDesktops,
  type DocumentsLanguage,
} from "@/features/landing/landing-mockups.ts"
import { Eyebrow, Glow } from "@/features/landing/landing-parts.tsx"
import type { TranslationKey } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

interface AccountantFact {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly body: TranslationKey
}

const accountantFacts: ReadonlyArray<AccountantFact> = [
  {
    icon: CalendarDaysIcon,
    title: "landing.accountant.summary.title",
    body: "landing.accountant.summary.body",
  },
  {
    icon: ReceiptTextIcon,
    title: "landing.accountant.records.title",
    body: "landing.accountant.records.body",
  },
  {
    icon: SendIcon,
    title: "landing.accountant.send.title",
    body: "landing.accountant.send.body",
  },
]

/**
 * A few columns of the summary by day (closing/0017) as the export writes
 * them, Czech in every language of the page. The rows are what the
 * sales in the window above export to, the `accounting-documents` screenshot
 * scenario's: a retake on another day moves their day.
 */
const sheet = {
  fileName: "doklady-souhrn-2026-12-01_2026-12-31.csv",
  columns: [
    "Den plnění",
    "Způsob platby",
    "Základ 21\u00a0%",
    "DPH 21\u00a0%",
    "Základ 12\u00a0%",
    "DPH 12\u00a0%",
    "Celkem",
  ],
  rows: [
    [
      "2026-12-23",
      "hotově",
      "1140,49",
      "239,51",
      "8424,11",
      "1010,89",
      "10815,00",
    ],
    [
      "2026-12-23",
      "převodem",
      "1520,66",
      "319,34",
      "17013,39",
      "2041,61",
      "20895,00",
    ],
  ],
} as const

/** The day and the way of payment read from the left, amounts from the right. */
const textColumns = 2

/** A cell's look by its column: a phone leaves the VAT columns out. */
const cellClassName = (column: number) =>
  cn(
    "px-1.5 py-2 first:pl-4 last:pr-4",
    column < textColumns ? "text-left" : "text-right",
    column >= textColumns &&
      column < sheet.columns.length - 1 &&
      "max-sm:hidden"
  )

/** The exported file, opened as a spreadsheet. */
function Spreadsheet({ label }: { readonly label: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl">
      <p className="flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold">
        <FileSpreadsheetIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-(--landing-ink)"
        />
        <span className="truncate" translate="no">
          {sheet.fileName}
        </span>
      </p>
      <table
        aria-label={label}
        lang="cs"
        className="w-full text-xs tabular-nums"
      >
        <thead className="align-bottom text-muted-foreground">
          <tr>
            {sheet.columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cn("font-medium", cellClassName(index))}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, index) => (
            <tr
              key={row.join()}
              className="landing-export-row border-t"
              style={{ animationDelay: `${2.75 + index * 0.35}s` }}
            >
              {row.map((cell, index) => (
                <td
                  key={sheet.columns[index]}
                  className={cn(
                    "whitespace-nowrap last:font-semibold",
                    cellClassName(index)
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The app in a desktop window. A phone shows its left part, large enough to
 * read, and lets the rest run off the screen.
 */
function DesktopWindow({
  image,
  alt,
}: {
  readonly image: StaticImageData
  readonly alt: string
}) {
  return (
    <div className="relative w-[150%] overflow-hidden rounded-xl border border-white/10 bg-[#1b1c1e] shadow-2xl sm:w-[85%] sm:rounded-2xl lg:w-[90%]">
      <div aria-hidden="true" className="flex gap-1.5 px-4 py-3">
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
        <span className="size-2.5 rounded-full bg-white/20" />
      </div>
      <div className="relative">
        <img
          src={image.src}
          alt={alt}
          width={image.width}
          height={image.height}
          loading="lazy"
          className="h-auto w-full"
        />
        {/* Over the export button, the same in every language. */}
        <div aria-hidden="true" className="landing-export-press" />
        <MousePointer2Icon
          aria-hidden="true"
          className="landing-export-pointer h-auto fill-white text-black"
        />
      </div>
    </div>
  )
}

/**
 * The accountant's documents of a month, on the pages that show documents
 * (landing/0025).
 */
export function LandingAccountant({
  language,
}: {
  readonly language: DocumentsLanguage
}) {
  const t = landingT(language)

  return (
    <section
      id="accountant"
      className="relative isolate scroll-mt-16 overflow-hidden"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[36rem_1fr] lg:gap-10 xl:grid-cols-[38rem_1fr] xl:gap-14">
          <Reveal className="flex flex-col items-start gap-5 lg:order-last">
            <Eyebrow>{t("landing.accountant.eyebrow")}</Eyebrow>
            <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {t("landing.accountant.title")}
            </h2>
            <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
              {t("landing.accountant.body")}
            </p>
            <ul className="flex flex-col gap-4">
              {accountantFacts.map((fact) => {
                const Icon = fact.icon
                return (
                  <li key={fact.title} className="flex gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-(--landing-ink)">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <h3 className="font-bold tracking-tight">
                        {t(fact.title)}
                      </h3>
                      <p className="leading-snug text-pretty text-muted-foreground">
                        {t(fact.body)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
            <LandingLink
              className="inline-flex items-center gap-1 font-semibold text-(--landing-ink) hover:underline"
              href={documentPaths("help/podklady-pro-ucetni")[language]}
            >
              {t("landing.accountant.link")}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </LandingLink>
          </Reveal>
          <Reveal>
            <Scene className="relative">
              <Glow size="80%" top="50%" left="50%" />
              <DesktopWindow
                image={accountingDesktops[language]}
                alt={t("landing.accountant.app.alt")}
              />
              {/* The file the window's button makes, over its lower corner. */}
              <div className="landing-export-file relative -mt-12 sm:-mt-24 sm:ml-auto sm:max-w-xl">
                <Spreadsheet label={t("landing.accountant.sheet.label")} />
              </div>
            </Scene>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
