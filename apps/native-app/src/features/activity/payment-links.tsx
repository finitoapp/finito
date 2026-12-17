import type { InferRow } from "@evolu/common"
import {
  billStatusLabelKey,
  paymentMethodLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { refundMethodLabelKey } from "@payky/app-shared/refund-form"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { deriveBillSummaryTotal } from "@payky/core/modules/bill-line/bill-line-utils"
import { paymentLinksQuery } from "@payky/core/modules/payment/payment-links-queries"
import type { paymentReconciliationsQuery } from "@payky/core/modules/payment/payment-queries"
import type {
  PaymentId,
  PaymentStatus,
} from "@payky/core/modules/payment/payment-types"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import ArrowDownLeft from "lucide-react-native/icons/arrow-down-left"
import FileText from "lucide-react-native/icons/file-text"
import Receipt from "lucide-react-native/icons/receipt"
import Undo2 from "lucide-react-native/icons/undo-2"
import { YStack } from "tamagui"
import { Section } from "../../components/section.tsx"
import { useAccess } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import {
  useBillLineSummaries,
  useBillStatus,
} from "../shared/use-bill-state.ts"
import { useDocumentsOverview } from "../shared/use-documents-overview.ts"
import { documentHref } from "./documents-page.tsx"
import { LinkCard } from "./link-card.tsx"
import { PaymentClosingLink } from "./payment-closing.tsx"
import { formatSignedMoney, transactionHref } from "./transactions-page.tsx"

/**
 * Everything a payment is tied to, at the top of its detail (navigation/0020):
 * its bill, and under it, indented as what the bill was paid by, the money
 * that came for it and whether a job or staff paired it, its documents, its
 * refunds and the closing that took it (`PaymentClosingLink`). What should be
 * there and is not yet — the money of a payment still waiting, the document
 * of a payment waiting for one — is a dashed amber box. Each card opens what
 * it names, on a phone and a wide window alike, but that the money, the
 * documents and the closing open in Accounting, only on a device allowed
 * `admin`.
 */
export function PaymentLinks({
  paymentId,
  billId,
  status,
  reconciliations,
}: {
  readonly paymentId: PaymentId
  readonly billId: BillId | null
  readonly status: PaymentStatus
  readonly reconciliations: ReadonlyArray<
    InferRow<ReturnType<typeof paymentReconciliationsQuery>>
  >
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  // The money's, the documents' and the closing's screens are Accounting's,
  // the owner's (navigation/0023): a staff device sees the cards unpressable
  // rather than being sent to the PIN.
  const admin = useAccess().effective.has("admin")
  const [links] = useEvoluQuery(paymentLinksQuery([paymentId])).data
  const refunds = useEvoluQuery(refundsByPaymentIdQuery(paymentId)).data
  const { marks } = useDocumentsOverview()
  const mark = marks.get(paymentId)
  const documents = links?.documents ?? []
  const group = (
    <>
      {reconciliations.map(({ accountTransactionId, ...reconciliation }) =>
        accountTransactionId === null ? null : (
          <LinkCard
            key={reconciliation.id}
            icon={ArrowDownLeft}
            tone="success"
            href={admin ? transactionHref(accountTransactionId) : undefined}
            title={t("activity.links.transactionRow", {
              method: t(paymentMethodLabelKey[reconciliation.transactionKind]),
            })}
            subtitle={[
              reconciliation.transactionOccurredAt === null
                ? null
                : formatTime(
                    new Date(reconciliation.transactionOccurredAt),
                    locale
                  ),
              formatSignedMoney(
                reconciliation.transactionAmount,
                reconciliation.transactionCurrency,
                locale
              ),
              t(
                reconciliation.source === "manual"
                  ? "activity.links.pairedManually"
                  : "activity.links.pairedAutomatically"
              ),
            ]
              .filter((part) => part !== null)
              .join(" · ")}
          />
        )
      )}
      {status === "pending" && reconciliations.length === 0 ? (
        <LinkCard
          icon={ArrowDownLeft}
          tone="warning"
          missing
          title={t("activity.links.missingMoneyRow")}
          subtitle={t("activity.links.missingMoneyHint")}
        />
      ) : null}
      {documents.map((document) => (
        <LinkCard
          key={document.id}
          icon={FileText}
          tone="warning"
          href={admin ? documentHref(document.id) : undefined}
          title={t(
            document.originalDocumentId === null
              ? "activity.links.documentRow"
              : "activity.links.correctionRow",
            { number: document.number }
          )}
          subtitle={
            document.kind === "fullTaxDocument"
              ? t("activity.links.taxDocumentKind")
              : t("activity.links.documentKind")
          }
        />
      ))}
      {mark === "waits" || mark === "undecided" ? (
        <LinkCard
          icon={FileText}
          tone="warning"
          missing
          title={t("activity.links.missingDocumentRow")}
          subtitle={t("activity.links.missingDocumentHint")}
        />
      ) : null}
      {refunds.map((refund) => (
        <LinkCard
          key={refund.id}
          icon={Undo2}
          tone="neutral"
          href={{
            pathname: "/activity/[paymentId]/refunds/[refundId]",
            params: { paymentId, refundId: refund.id },
          }}
          title={t("activity.links.refundRow", {
            amount: formatMoney(
              { value: refund.amount, currency: refund.currency },
              locale
            ),
          })}
          subtitle={`${t(refundMethodLabelKey[refund.method])} · ${formatDateTime(
            new Date(refund.refundedAt),
            locale
          )}`}
        />
      ))}
      <PaymentClosingLink
        paymentId={paymentId}
        admin={admin}
        withMoney={status === "paid" || reconciliations.length > 0}
      />
    </>
  )

  return (
    <Section title={t("activity.links.title")}>
      <YStack gap={8}>
        {billId === null ? (
          group
        ) : (
          <>
            <BillLink billId={billId} />
            <YStack
              ml={25}
              pl={20}
              py={4}
              gap={8}
              borderLeftWidth={2}
              borderLeftColor="border-subtle"
            >
              {group}
            </YStack>
          </>
        )}
      </YStack>
    </Section>
  )
}

/**
 * The bill's card, the block's head: "Bill · Table 4" over its status and
 * total, once they have loaded.
 */
function BillLink({ billId }: { readonly billId: BillId }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [bill] = useEvoluQuery(billByIdQuery(billId)).data
  const billStatus = useBillStatus(billId)
  const total = deriveBillSummaryTotal(useBillLineSummaries(billId))
  return (
    <LinkCard
      icon={Receipt}
      tone="neutral"
      lead
      href={{ pathname: "/activity/bills/[billId]", params: { billId } }}
      title={t("activity.links.billRow", {
        bill:
          bill === undefined
            ? ""
            : (bill.label ??
              t("bill.list.label", { number: bill.displayNumber })),
      })}
      subtitle={
        bill === undefined || billStatus === undefined
          ? null
          : `${t(billStatusLabelKey[billStatus.status])} · ${formatMoney(
              { value: total, currency: bill.currency },
              locale
            )}`
      }
    />
  )
}
