import type { SharedOwner } from "@evolu/common"
import {
  documentPrintout,
  documentPrintoutInTheApp,
  documentPrintoutInTheAppId,
} from "@payky/app-shared/document-printout"
import { formatMoney } from "@payky/app-shared/format-money"
import type { DocumentLinkContent } from "@payky/core/modules/document-link/document-link-types"
import {
  CurrencySchema,
  IntegerSchema,
} from "@payky/core/modules/shared/schema"
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query"
import { isValid, parseISO } from "date-fns"
import {
  Clock,
  Download,
  FileClock,
  FileX,
  Link2Off,
  Share2,
  TriangleAlert,
  WifiOff,
} from "lucide-react"
import { useState } from "react"
import { z } from "zod"
import appIcon from "./assets/app-icon.png"
import { documentLinkFromHash } from "./document-link-hash.ts"
import { currentLanguage, t } from "./i18n.ts"
import { LoadingState } from "./loading-state.tsx"
import { BackHomeButton, CodeBox, goHome, StateMessage } from "./page.tsx"
import { readReceipt } from "./read-receipt.ts"

const queryClient = new QueryClient({
  defaultOptions: {
    // The read answers a missing receipt itself, after every relay.
    queries: { retry: false, staleTime: Infinity, refetchOnWindowFocus: false },
  },
})

/** The receipt a non-empty `location.hash` names, or why there is none. */
export function ReceiptPage({ hash }: { readonly hash: string }) {
  const link = documentLinkFromHash(hash)
  if (link.type !== "valid")
    return (
      <StateMessage
        icon={Link2Off}
        title={t("invalid.title")}
        lead={t("invalid.lead")}
      >
        <CodeBox
          label={t("invalid.opened")}
          code={`${window.location.host}/${hash}`}
        />
        <BackHomeButton onPress={goHome} />
      </StateMessage>
    )
  return (
    <QueryClientProvider client={queryClient}>
      <ReceiptRead owner={link.owner} />
    </QueryClientProvider>
  )
}

function ReceiptRead({ owner }: { readonly owner: SharedOwner }) {
  const read = useQuery({
    queryKey: ["documentLink", owner.id],
    queryFn: () => readReceipt(owner),
  })

  if (read.isFetching) return <LoadingState />
  if (read.isError) return <Failed />
  if (read.data === undefined) return <LoadingState />
  if (read.data.ok) return <Receipt content={read.data.value} />
  if (read.data.error.type === "DocumentLinkUnreadable")
    return (
      <StateMessage
        icon={FileX}
        title={t("unreadable.title")}
        lead={t("unreadable.lead")}
      >
        <ReloadButton />
      </StateMessage>
    )
  const retry = (
    <button
      type="button"
      className="button secondary small"
      onClick={() => void read.refetch()}
    >
      {t("common.retry")}
    </button>
  )
  if (read.data.error.type === "DocumentLinkUnreachable")
    return (
      <StateMessage
        icon={WifiOff}
        title={t("unreachable.title")}
        lead={t("unreachable.lead")}
      >
        {retry}
      </StateMessage>
    )
  return (
    <StateMessage
      icon={FileClock}
      title={t("unavailable.title")}
      lead={t("unavailable.lead")}
    >
      <div className="card">
        <strong className="text">{t("unavailable.askTitle")}</strong>
        <span className="small muted">{t("unavailable.askText")}</span>
      </div>
      {retry}
    </StateMessage>
  )
}

function Failed() {
  return (
    <StateMessage
      icon={TriangleAlert}
      title={t("failed.title")}
      lead={t("failed.lead")}
    >
      <ReloadButton />
    </StateMessage>
  )
}

function ReloadButton() {
  return (
    <button
      type="button"
      className="button secondary small"
      onClick={() => window.location.reload()}
    >
      {t("common.reload")}
    </button>
  )
}

const MoneySchema = z.object({ value: IntegerSchema, currency: CurrencySchema })

const formatTotal = ({ total, currency }: DocumentLinkContent): string => {
  const money = MoneySchema.safeParse({ value: total, currency })
  return money.success
    ? formatMoney(money.data, currentLanguage())
    : `${total} ${currency}`
}

/** `issuedAt` is the till's local time; read and shown as local, it stays so. */
const formatIssuedAt = (issuedAt: string): string => {
  const date = parseISO(issuedAt)
  return isValid(date)
    ? new Intl.DateTimeFormat(currentLanguage(), {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date)
    : issuedAt
}

/** The browser's print dialog, on the printout alone: "Save as PDF" keeps it. */
const printReceipt = (content: DocumentLinkContent) => {
  document.getElementById(documentPrintoutInTheAppId)?.remove()
  const printed = document.createElement("div")
  printed.id = documentPrintoutInTheAppId
  printed.innerHTML = documentPrintoutInTheApp(documentPrintout(content.rows))
  document.body.append(printed)
  // The saved PDF is named after the page's title.
  const title = document.title
  document.title = t("receipt.fileName", { number: content.number })
  window.addEventListener(
    "afterprint",
    () => {
      printed.remove()
      document.title = title
    },
    { once: true }
  )
  window.print()
}

function Receipt({ content }: { readonly content: DocumentLinkContent }) {
  const [copied, setCopied] = useState(false)
  const printout = documentPrintout(content.rows)

  const share = async () => {
    const url = window.location.href
    if (navigator.share !== undefined) {
      // A dismissed share sheet rejects; nothing to tell.
      await navigator.share({ url }).catch(() => {})
      return
    }
    await navigator.clipboard
      .writeText(url)
      .then(() => setCopied(true))
      .catch(() => {})
  }

  return (
    <>
      <div className="heading compact">
        <h1 className="title-lg">{content.sellerName}</h1>
      </div>
      <section className="card summary">
        <div className="summary-top small muted">
          <span>{t("receipt.total")}</span>
          <span>{t("receipt.number", { number: content.number })}</span>
        </div>
        <div className="total">{formatTotal(content)}</div>
        <div className="rule" />
        <div className="issued small">
          <Clock size={16} aria-hidden />
          <span>
            {t("receipt.issued", { date: formatIssuedAt(content.issuedAt) })}
          </span>
        </div>
      </section>
      <div className="actions">
        <button
          type="button"
          className="button primary"
          onClick={() => printReceipt(content)}
        >
          <Download size={20} aria-hidden />
          {t("receipt.downloadPdf")}
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => void share()}
        >
          <Share2 size={20} aria-hidden />
          {t(copied ? "receipt.copied" : "receipt.share")}
        </button>
      </div>
      <p className="note">{t("receipt.limitedNote")}</p>
      <div className="paper">
        <style>{printout.style}</style>
        <div
          // biome-ignore lint/security/noDangerouslySetInnerHtml: documentPrintout's markup, its text escaped
          dangerouslySetInnerHTML={{ __html: printout.body }}
        />
      </div>
      <p className="tiny muted center">{t("receipt.footnote")}</p>
      <div className="made-by tiny muted">
        <img src={appIcon} alt="" width={16} height={16} />
        {t("receipt.issuedBy")}
      </div>
    </>
  )
}
