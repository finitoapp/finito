import "@/features/landing/landing-receipt.css"

import { paperLines } from "@payky/app-shared/paper-lines"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { TaxDocumentContent } from "@payky/core/modules/tax-document/tax-document-types"
import {
  ArrowRightIcon,
  DownloadIcon,
  type LucideIcon,
  PrinterIcon,
  Share2Icon,
  SmartphoneIcon,
} from "lucide-react"
import { landingT } from "@/core/landing-copy.ts"
import { documentPaths, pageUrl } from "@/core/landing-documents.ts"
import { Reveal } from "@/features/landing/landing-effects.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import type { DocumentsLanguage } from "@/features/landing/landing-mockups.ts"
import {
  Eyebrow,
  Glow,
  PhoneFrame,
  Placed,
} from "@/features/landing/landing-parts.tsx"
import { qrPath } from "@/lib/qr-path.ts"
import { cn } from "@/lib/utils.ts"

const line = (name: string, amount: number) => ({
  itemId: name,
  catalogItemId: null,
  name,
  quantity: 1,
  unitAmount: amount,
  amount,
  discount: 0,
  ratePercentage: 1200,
  rateName: "Snížená",
})

/** The café's sale the phones above are paid for: CZK 249 by bank transfer. */
const sampleReceipt: TaxDocumentContent = {
  kind: "simplifiedTaxDocument",
  number: "2026-A-000042",
  issuedOn: "2026-12-23",
  issuedAtTime: "09:41",
  suppliedOn: null,
  currency: "CZK",
  seller: {
    publicName: "Kavárna U Lípy",
    legalName: "Lípa Gastro s.r.o.",
    legalNameAddition: null,
    address: { addressLine: "Lipová 12", city: "Brno", postalCode: "602 00" },
    establishmentAddress: null,
    registrationNumber: "12345678",
    vatNumber: "CZ12345678",
    registerEntry: "C 12345 vedená u KS v Brně",
  },
  lines: [
    line("Cheesecake", 8_900),
    line("Pomerančový džus", 4_500),
    line("Brownie", 6_000),
    line("Ledový čaj", 5_500),
  ],
  tipLines: [],
  recap: [
    {
      ratePercentage: 1200,
      rateName: "Snížená",
      base: 22_232,
      tax: 2_668,
      total: 24_900,
    },
  ],
  goodsTotal: 24_900,
  rounding: 0,
  tip: 0,
  overpayment: 0,
  paid: 24_900,
  paymentMethod: "transfer",
  settlement: { accountTransactionId: "sample", coveredTransactionIds: [] },
  footer: "Děkujeme za návštěvu!",
}

/** The receipt as the app prints it, Czech in every language of the page. */
const receiptLines = paperLines(
  documentPrintRows(sampleReceipt, { type: "none" }, null)
).flatMap((row) => (row.type === "text" ? [row] : []))

/** The printer's 32 characters a line, in type as large as fits the width. */
function ReceiptText({ label }: { readonly label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      lang="cs"
      translate="no"
      className="@container"
    >
      <div className="font-mono text-[5.2cqw] leading-tight font-medium whitespace-pre">
        {receiptLines.map((row, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed lines, some of them the same
            key={index}
            className={cn(
              row.align === "center" && "text-center",
              row.bold && "font-bold",
              row.large && "h-[2.5em]"
            )}
          >
            {row.large ? (
              <span className="block origin-top scale-y-200">{row.text}</span>
            ) : (
              row.text
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function PrintedReceipt({ label }: { readonly label: string }) {
  return (
    <div className="w-full">
      <div aria-hidden="true" className="landing-receipt-printer" />
      <div className="landing-receipt-slot">
        <div className="landing-receipt-print">
          <div className="landing-receipt">
            <ReceiptText label={label} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** The digital receipt's page, `apps/document-link`, on the customer's phone. */
function ReceiptOnPhone({
  language,
}: {
  readonly language: DocumentsLanguage
}) {
  const t = landingT(language)
  // Whoever scans it here lands on the guide, not on a receipt that is none.
  const { size, path } = qrPath(pageUrl("help/uctenka-do-mobilu", language))
  return (
    <div className="relative w-full pb-6">
      <Glow size="90%" top="50%" left="55%" />
      <div className="relative ml-auto w-[68%]">
        <PhoneFrame>
          <div className="@container flex aspect-[9/19.5] flex-col overflow-hidden rounded-[1.2rem] bg-[#f3f2ee] text-[#1b1e21]">
            <div className="min-h-0 flex-1 overflow-hidden px-[5%] pt-[9%]">
              <div className="bg-[#fffefa] px-[6%] py-[6%] shadow-lg">
                <ReceiptText label={t("landing.receipts.phone.alt")} />
              </div>
            </div>
            {/* Sized by the screen, as the receipt's type is. */}
            <div
              aria-hidden="true"
              className="flex gap-[3cqw] bg-[#f3f2ee] p-[5cqw] text-[5.5cqw] font-semibold shadow-[0_-8px_16px_#f3f2ee]"
            >
              <span className="flex h-[17cqw] flex-1 items-center justify-center gap-[3cqw] rounded-[5cqw] bg-primary text-primary-foreground">
                <DownloadIcon className="size-[7cqw]" />
                {t("landing.receipts.phone.pdf")}
              </span>
              <span className="flex size-[17cqw] items-center justify-center rounded-[5cqw] border border-black/10 bg-white">
                <Share2Icon className="size-[7cqw]" />
              </span>
            </div>
          </div>
        </PhoneFrame>
      </div>
      <Placed left="0" bottom="0" width="37%" className="z-10">
        <div className="flex flex-col gap-2 rounded-xl border bg-card p-1.5 sm:rounded-2xl sm:p-2.5 text-card-foreground shadow-2xl">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={t("landing.receipts.qr.alt")}
            shapeRendering="crispEdges"
            className="w-full rounded-xl bg-white"
          >
            <path d={path} fill="#000" />
          </svg>
          <p className="hidden text-center text-xs leading-snug font-semibold text-balance sm:block">
            {t("landing.receipts.phone.scan")}
          </p>
        </div>
      </Placed>
    </div>
  )
}

/** One way to hand the receipt over: what it takes, and its guide. */
function Way({
  icon: Icon,
  title,
  body,
  link,
  href,
}: {
  readonly icon: LucideIcon
  readonly title: string
  readonly body: string
  readonly link: string
  readonly href: string
}) {
  return (
    <li className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-(--landing-ink)">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="flex flex-col items-start gap-1">
        <h3 className="font-bold tracking-tight">{title}</h3>
        <p className="leading-snug text-pretty text-muted-foreground">{body}</p>
        <LandingLink
          className="inline-flex items-center gap-1 font-semibold text-(--landing-ink) hover:underline"
          href={href}
        >
          {link}
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </LandingLink>
      </div>
    </li>
  )
}

/**
 * The same receipt printed and on the customer's phone, on the pages that
 * show documents (landing/0026).
 */
export function LandingReceipts({
  language,
}: {
  readonly language: DocumentsLanguage
}) {
  const t = landingT(language)
  return (
    <section
      id="receipts"
      className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-14">
        <Reveal className="flex flex-col gap-5">
          <Eyebrow>{t("landing.receipts.eyebrow")}</Eyebrow>
          <h2 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
            {t("landing.receipts.title")}
          </h2>
          <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
            {t("landing.receipts.body")}
          </p>
          <ul className="flex flex-col gap-5">
            <Way
              icon={PrinterIcon}
              title={t("landing.receipts.print.title")}
              body={t("landing.receipts.print.body")}
              link={t("landing.receipts.print.link")}
              href={documentPaths("help/tiskarna-uctenek")[language]}
            />
            <Way
              icon={SmartphoneIcon}
              title={t("landing.receipts.phone.title")}
              body={t("landing.receipts.phone.body")}
              link={t("landing.receipts.phone.link")}
              href={documentPaths("help/uctenka-do-mobilu")[language]}
            />
          </ul>
        </Reveal>
        {/* Its own reveal: the paper prints once it is in view itself. */}
        <Reveal className="mx-auto grid w-full max-w-lg grid-cols-[5fr_6fr] items-start gap-2 sm:gap-6 lg:max-w-none">
          <PrintedReceipt label={t("landing.receipts.print.alt")} />
          <ReceiptOnPhone language={language} />
        </Reveal>
      </div>
    </section>
  )
}
