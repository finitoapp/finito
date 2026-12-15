import type { InferRow } from "@evolu/common"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatDateTime } from "@payky/app-shared/format-date"
import { refundMethodLabelKey } from "@payky/app-shared/refund-form"
import type { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { paymentsWithClaimsByBillIdQuery } from "@payky/core/modules/payment/payment-queries"
import { derivePaymentStatus } from "@payky/core/modules/payment/payment-status-utils"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { refundSummariesByBillIdQuery } from "@payky/core/modules/refund/refund-queries"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import { Text } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "../../components/ui/timeline.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize } from "../../theme/tokens.ts"
import { useBillStatus } from "../shared/use-bill-state.ts"
import { OptionalRow, Technical } from "./detail-parts.tsx"

type BillRow = InferRow<ReturnType<typeof billByIdQuery>>

interface HistoryEvent {
  readonly key: string
  readonly at: number
  readonly title: string
  readonly line?: string
}

/**
 * "Průběh": what happened to the bill, oldest first, as one timeline: its
 * opening, each payment paid (or created, or canceled), its closing or
 * cancellation, then each refund of its payments.
 */
export function BillHistory({
  billId,
  bill,
}: {
  readonly billId: BillId
  readonly bill: BillRow
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const payments = useEvoluQuery(paymentsWithClaimsByBillIdQuery(billId)).data
  const refunds = useEvoluQuery(refundSummariesByBillIdQuery(billId)).data
  const tables = useEvoluQuery(tablesQuery).data
  const status = useBillStatus(billId)?.status
  const table = tables.find((candidate) => candidate.id === bill.tableId)

  const events: ReadonlyArray<HistoryEvent> = [
    {
      key: "opened",
      at: new Date(bill.createdAt).getTime(),
      title: t("billDetail.history.opened"),
      line:
        bill.tableId === null
          ? t("billDetail.noTable")
          : (table?.name ?? t("billDetail.emptyValue")),
    },
    ...payments.map((payment): HistoryEvent => {
      const number = formatPaymentNumber(payment) ?? t("billDetail.emptyValue")
      // Expired reads as created here, so the status needs no clock.
      const paymentStatus = derivePaymentStatus({
        canceledAt: payment.canceledAt,
        confirmedPaidAt: payment.confirmedPaidAt,
        expiresAt: null,
        hasActiveClaim: payment.claimedTransactions.length > 0,
        now: new Date(),
      })
      const amount = formatMoney(
        { value: payment.amount, currency: payment.currency },
        locale
      )
      if (paymentStatus === "paid") {
        const methods = [
          ...new Set(
            payment.claimedTransactions.map(({ kind }) =>
              t(paymentMethodLabelKey[kind])
            )
          ),
        ]
        return {
          key: payment.id,
          at:
            payment.confirmedPaidAt ??
            Math.min(
              ...payment.claimedTransactions.flatMap(({ claimedAt }) =>
                claimedAt === null ? [] : [new Date(claimedAt).getTime()]
              ),
              new Date(payment.createdAt).getTime()
            ),
          title: t("billDetail.history.paymentPaid", { number }),
          line: [...methods, amount].join(" · "),
        }
      }
      return paymentStatus === "canceled" && payment.canceledAt !== null
        ? {
            key: payment.id,
            at: payment.canceledAt,
            title: t("billDetail.history.paymentCanceled", { number }),
            line: amount,
          }
        : {
            key: payment.id,
            at: new Date(payment.createdAt).getTime(),
            title: t("billDetail.history.paymentCreated", { number }),
            line: amount,
          }
    }),
    ...(status === "closed" && bill.closedAt !== null
      ? [
          {
            key: "closed",
            at: bill.closedAt,
            title: t("billDetail.history.closed"),
          },
        ]
      : status === "canceled" && bill.canceledAt !== null
        ? [
            {
              key: "canceled",
              at: bill.canceledAt,
              title: t("billDetail.history.canceled"),
            },
          ]
        : []),
    ...refunds.flatMap(({ id, method, refundedAt, amount, currency }) =>
      method === null || refundedAt === null
        ? []
        : [
            {
              key: id,
              at: refundedAt,
              title: t("billDetail.history.refunded", {
                amount: formatMoney({ value: amount, currency }, locale),
              }),
              line: t(refundMethodLabelKey[method]),
            },
          ]
    ),
  ].toSorted((a, b) => a.at - b.at)

  return (
    <Section title={t("paymentDetail.history.title")}>
      <Card>
        <CardContent gap={16}>
          <Timeline value={events.length}>
            {events.map((event, index) => (
              <TimelineItem
                key={event.key}
                step={index + 1}
                last={index === events.length - 1}
              >
                <TimelineHeader>
                  <TimelineDate>
                    {formatDateTime(new Date(event.at), locale)}
                  </TimelineDate>
                  <TimelineTitle>{event.title}</TimelineTitle>
                </TimelineHeader>
                <TimelineIndicator />
                <TimelineSeparator />
                {event.line === undefined ? null : (
                  <TimelineContent mt={4} gap={2}>
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {event.line}
                    </Text>
                  </TimelineContent>
                )}
              </TimelineItem>
            ))}
          </Timeline>
        </CardContent>
      </Card>
    </Section>
  )
}

/** Technické údaje: the bill's identifiers in one collapsed block. */
export function BillTechnical({ bill }: { readonly bill: BillRow }) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <Technical>
      <OptionalRow mono label={t("billDetail.id")} value={bill.id} />
      <OptionalRow
        mono
        label={t("paymentDetail.deviceId")}
        value={bill.deviceId}
      />
      {bill.updatedAt === null ? null : (
        <DetailRow
          label={t("paymentDetail.updatedAt")}
          value={formatDateTime(new Date(bill.updatedAt), locale)}
        />
      )}
    </Technical>
  )
}
