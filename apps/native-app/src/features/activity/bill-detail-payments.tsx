import type { InferRow } from "@evolu/common"
import { refundBadgeLabel } from "@payky/app-shared/activity-history"
import {
  paymentMethodLabelKey,
  paymentStatusLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { useNow } from "@payky/app-shared/use-now"
import type { BillId, BillStatus } from "@payky/core/modules/bill/bill-types"
import { allocateDiscount } from "@payky/core/modules/bill-line/bill-line-discount-utils"
import {
  calculateTaxRecap,
  hasTaxableLines,
} from "@payky/core/modules/bill-line/bill-line-tax-utils"
import { deriveBillSummaryTotal } from "@payky/core/modules/bill-line/bill-line-utils"
import { eetSalesByBillIdQuery } from "@payky/core/modules/eet/eet-queries"
import {
  paymentCardSwitchioDetailQuery,
  paymentsWithClaimsByBillIdQuery,
} from "@payky/core/modules/payment/payment-queries"
import {
  derivePaymentHasCancellationCollision,
  derivePaymentStatus,
} from "@payky/core/modules/payment/payment-status-utils"
import type { PaymentStatus } from "@payky/core/modules/payment/payment-types"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { refundSummariesByBillIdQuery } from "@payky/core/modules/refund/refund-queries"
import {
  type PaymentRefundSummary,
  summarizeRefundsByPayment,
} from "@payky/core/modules/refund/refund-utils"
import { type FiatCurrency, Integer } from "@payky/core/modules/shared/schema"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { isSameDay } from "date-fns"
import Clock from "lucide-react-native/icons/clock"
import { useMemo } from "react"
import { Text, XStack, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import { VerticalNavRow } from "../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { EetSaleStatusLabel } from "../shared/eet-sale-status.tsx"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { TaxRecap } from "../shared/tax-recap.tsx"
import { useBillLineSummaries } from "../shared/use-bill-state.ts"
import { ActivityIssueBadges } from "./activity-parts.tsx"
import { BillLines, FactTile } from "./detail-parts.tsx"
import { PaymentStatusBadge } from "./payment-status-display.tsx"

type BillPaymentRow = InferRow<
  ReturnType<typeof paymentsWithClaimsByBillIdQuery>
>

type BillEetSale = InferRow<ReturnType<typeof eetSalesByBillIdQuery>>

/**
 * The bill's payments as one card: a row per payment, linking to its detail,
 * then what was paid, the claimed sum while the bill is open and the paid
 * payments' sum once it is not, split into the bill and its tips.
 */
export function BillPayments({
  billId,
  billStatus,
  currency,
  claimedSum,
}: {
  readonly billId: BillId
  readonly billStatus: BillStatus
  readonly currency: FiatCurrency
  /** The tip-excluded sum of the bill's claims (`useBillCoverage`). */
  readonly claimedSum: Integer
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const payments = useEvoluQuery(paymentsWithClaimsByBillIdQuery(billId)).data
  usePreloadEvoluQueries(
    useMemo(
      () =>
        payments.map((payment) => paymentCardSwitchioDetailQuery(payment.id)),
      [payments]
    )
  )
  const refundsByPayment = summarizeRefundsByPayment(
    useEvoluQuery(refundSummariesByBillIdQuery(billId)).data
  )
  const eetSales = useEvoluQuery(eetSalesByBillIdQuery(billId)).data
  const now = useNow(payments.map((payment) => payment.expiresAt))
  const statuses = payments.map((payment) =>
    derivePaymentStatus({
      canceledAt: payment.canceledAt,
      confirmedPaidAt: payment.confirmedPaidAt,
      expiresAt: payment.expiresAt,
      hasActiveClaim: payment.claimedTransactions.length > 0,
      now,
    })
  )
  const paid = payments.filter((_, index) => statuses[index] === "paid")
  const tipSum = paid.reduce(
    (sum, payment) => sum + payment.receivedTipAmount,
    0
  )
  const money = (value: number) =>
    formatMoney({ value: Integer(value), currency }, locale)

  return (
    <Section
      title={
        payments.length === 0
          ? t("billDetail.payments")
          : t("billDetail.payments.withCount", { count: payments.length })
      }
    >
      <Card>
        <CardContent gap={12}>
          {payments.length === 0 ? (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("billDetail.payments.empty")}
            </Text>
          ) : (
            <>
              <YStack mx={-16}>
                {payments.map((payment, index) => (
                  <PaymentRow
                    key={payment.id}
                    first={index === 0}
                    payment={payment}
                    status={statuses[index] ?? "pending"}
                    now={now}
                    eetSale={eetSales.find(
                      (sale) => sale.paymentId === payment.id
                    )}
                    refundSummary={refundsByPayment.get(payment.id)}
                  />
                ))}
              </YStack>
              <Separator />
              <YStack gap={4}>
                <DetailRow
                  emphasize
                  label={t(
                    billStatus === "open"
                      ? "billDetail.payments.paidOnBill"
                      : "billDetail.payments.paidTotal"
                  )}
                  value={money(
                    billStatus === "open"
                      ? claimedSum
                      : paid.reduce((sum, payment) => sum + payment.amount, 0)
                  )}
                />
                {tipSum > 0 ? (
                  <Text
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                    text="right"
                  >
                    {t("billDetail.payments.split", {
                      bill: money(claimedSum),
                      tip: money(tipSum),
                    })}
                  </Text>
                ) : null}
              </YStack>
            </>
          )}
        </CardContent>
      </Card>
    </Section>
  )
}

/**
 * One payment of the bill, a link to its detail: how it was paid, its number
 * and time, its status while it is not paid, a cancellation collision, its
 * EET sale, and its amount with what was given back of it.
 */
function PaymentRow({
  first,
  payment,
  status,
  now,
  eetSale,
  refundSummary,
}: {
  readonly first: boolean
  readonly payment: BillPaymentRow
  readonly status: PaymentStatus
  readonly now: Date
  readonly eetSale: BillEetSale | undefined
  readonly refundSummary: PaymentRefundSummary | undefined
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [card] = useEvoluQuery(paymentCardSwitchioDetailQuery(payment.id)).data
  const kind = payment.claimedTransactions[0]?.kind
  const hasCancellationCollision = derivePaymentHasCancellationCollision({
    canceledAt: payment.canceledAt,
    confirmedPaidAt: payment.confirmedPaidAt,
    hasActiveClaim: payment.claimedTransactions.length > 0,
  })
  const cardText =
    card === undefined
      ? ""
      : [card.cardLabel, card.maskedPan?.slice(-4) ?? null]
          .filter((part) => part !== null)
          .join(" •••• ")
  const title =
    kind === undefined
      ? t("billDetail.payments.noMethod")
      : kind === "cardSwitchio" && cardText !== ""
        ? t("billDetail.payments.card", { card: cardText })
        : t(paymentMethodLabelKey[kind])
  const createdAt = new Date(payment.createdAt)
  const number = formatPaymentNumber(payment)
  const sub = [
    number === null ? null : t("paymentDetail.number", { number }),
    isSameDay(createdAt, now)
      ? formatTime(createdAt, locale)
      : formatDateTime(createdAt, locale),
  ]
    .filter((part) => part !== null)
    .join(" · ")
  const amount = formatMoney(
    { value: payment.amount, currency: payment.currency },
    locale
  )
  const statusLabel = t(paymentStatusLabelKey[status])
  const refunded = refundBadgeLabel(refundSummary, t, (money) =>
    formatMoney(money, locale)
  )
  const showStatus = status !== "paid" && !hasCancellationCollision

  return (
    <VerticalNavRow
      first={first}
      item={{
        kind: "link",
        href: {
          pathname: "/activity/[paymentId]",
          params: { paymentId: payment.id },
        },
        accessibilityLabel: `${title}, ${amount}, ${statusLabel}`,
        stripeColor: hasCancellationCollision ? "warning-fill" : undefined,
        icon: (
          <FactTile
            icon={kind === undefined ? Clock : paymentMethodIcon[kind]}
          />
        ),
        label: (
          <YStack gap={4} items="flex-start">
            <Text
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.medium}
            >
              {title}
            </Text>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {sub}
            </Text>
            {showStatus || eetSale !== undefined ? (
              <XStack flexWrap="wrap" items="center" gap={4}>
                {showStatus ? (
                  <PaymentStatusBadge status={status} label={statusLabel} />
                ) : null}
                {eetSale === undefined ? null : (
                  <EetSaleStatusLabel sale={eetSale} />
                )}
              </XStack>
            ) : null}
            <ActivityIssueBadges
              issues={
                hasCancellationCollision
                  ? [t("paymentDetail.collision.title")]
                  : []
              }
            />
          </YStack>
        ),
        action: (
          <YStack items="flex-end" gap={4}>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.semibold}
            >
              {amount}
            </Text>
            {refunded === null ? null : (
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="warning"
                testID="refund-badge"
              >
                {refunded}
              </Text>
            )}
          </YStack>
        ),
      }}
    />
  )
}

/**
 * The bill's lines as one card: the lines, the VAT recap when any line is
 * taxed, and the bill's total.
 */
export function BillItems({
  billId,
  currency,
}: {
  readonly billId: BillId
  readonly currency: FiatCurrency
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const summaries = useBillLineSummaries(billId)
  const taxRates = useEvoluQuery(taxRatesQuery).data
  // VAT of the net lines, the bill's discount spread over its goods
  // (catalog/0003).
  const taxRecapRows = calculateTaxRecap(allocateDiscount(summaries), taxRates)
  return (
    <Section title={t("billDetail.items.title")}>
      <Card>
        <CardContent gap={12}>
          <BillLines
            summaries={summaries}
            emptyMessage={t("billDetail.items.empty")}
          />
          {hasTaxableLines(taxRecapRows) ? (
            <>
              <Separator />
              <TaxRecap rows={taxRecapRows} currency={currency} />
            </>
          ) : null}
          <Separator />
          <DetailRow
            emphasize
            label={t("paymentDetail.bill.total")}
            value={formatMoney(
              { value: deriveBillSummaryTotal(summaries), currency },
              locale
            )}
          />
        </CardContent>
      </Card>
    </Section>
  )
}
