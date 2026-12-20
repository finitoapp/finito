import type { SharedOwner } from "@evolu/common"
import {
  documentPrintout,
  documentPrintoutInTheApp,
  documentPrintoutInTheAppId,
} from "@payky/app-shared/document-printout"
import type { DocumentLinkContent } from "@payky/core/modules/document-link/document-link-types"
import { documentLinkRows } from "@payky/core/modules/document-link/document-link-utils"
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query"
import {
  Check,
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
import appIcon from "./assets/app-icon.png"
import { documentLinkFromHash } from "./document-link-hash.ts"
import { t } from "./i18n.ts"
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

/** The browser's print dialog, on the printout alone: "Save as PDF" keeps it. */
const printReceipt = (content: DocumentLinkContent) => {
  document.getElementById(documentPrintoutInTheAppId)?.remove()
  const printed = document.createElement("div")
  printed.id = documentPrintoutInTheAppId
  printed.innerHTML = documentPrintoutInTheApp(
    documentPrintout(documentLinkRows(content))
  )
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
  const printout = documentPrintout(documentLinkRows(content))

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
      <h1 className="visually-hidden">{content.sellerName}</h1>
      <div className="paper-shadow">
        <div className="paper">
          <style>{printout.style}</style>
          <div
            // biome-ignore lint/security/noDangerouslySetInnerHtml: documentPrintout's markup, its text escaped
            dangerouslySetInnerHTML={{ __html: printout.body }}
          />
        </div>
      </div>
      {/* The receipt first; what to do with it stays at hand below it. */}
      <div className="receipt-bar">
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
            className="button secondary square"
            aria-label={t(copied ? "receipt.copied" : "receipt.share")}
            title={t(copied ? "receipt.copied" : "receipt.share")}
            onClick={() => void share()}
          >
            {copied ? (
              <Check size={20} aria-hidden />
            ) : (
              <Share2 size={20} aria-hidden />
            )}
          </button>
        </div>
        <p className="receipt-bar-note tiny muted">
          <Clock size={14} aria-hidden />
          {t("receipt.keepNote")}
        </p>
      </div>
      <p className="tiny muted center">{t("receipt.footnote")}</p>
      <div className="made-by tiny muted">
        <img src={appIcon} alt="" width={16} height={16} />
        {t("receipt.issuedBy")}
      </div>
    </>
  )
}
