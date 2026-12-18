import type {
  BillCoverageMismatchReason,
  PaymentDetailRow,
} from "@payky/app-shared/activity-detail"
import { derivePaymentBillCoverageNotice } from "@payky/app-shared/activity-detail"
import { billStatusLabelKey } from "@payky/app-shared/activity-labels"
import { nameWithQuantity } from "@payky/app-shared/unit-labels"
import { claimedPaymentsByBillIdQuery } from "@payky/core/modules/bill/bill-coverage-queries"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { allocateDiscount } from "@payky/core/modules/bill-line/bill-line-discount-utils"
import {
  calculateTaxRecap,
  hasTaxableLines,
  type TaxRecapRow,
} from "@payky/core/modules/bill-line/bill-line-tax-utils"
import {
  deriveBillLineSummaryDiff,
  deriveBillSummaryTotal,
} from "@payky/core/modules/bill-line/bill-line-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { keypadSaleLinesByPaymentIdQuery } from "@payky/core/modules/payment-line/payment-line-queries"
import type {
  Integer,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { router } from "expo-router"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import { Suspense, useMemo } from "react"
import { Text, XStack, YStack } from "tamagui"
import { CollisionAlert } from "../../components/collision-alert.tsx"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { BillCancellationCollisionActions } from "../shared/bill-cancellation-collision-actions.tsx"
import { TaxRecap } from "../shared/tax-recap.tsx"
import {
  billStateQueries,
  useBillLineSummaries,
  useBillStatus,
} from "../shared/use-bill-state.ts"
import { BillStatusBadge } from "./bill-status-display.tsx"
import {
  BillCoverageWarning,
  BillLines,
  type BillLinesRow,
  PaidProgress,
} from "./detail-parts.tsx"
import {
  billLineSummaryDiffQueries,
  useBillCoverage,
  usePaymentLineSummaries,
} from "./use-bill-detail-data.ts"
import { paymentBillCardQueries } from "./use-preload-payment-detail.ts"

const openBill = (billId: BillId) =>
  router.push({ pathname: "/activity/bills/[billId]", params: { billId } })

/**
 * Where the payment's bill stands, when that needs saying: how much of a
 * bill still open is paid, with the way to it; a coverage warning for an
 * overpaid bill or one whose lines changed since the payment; a bill
 * cancellation collision. Nothing for a bill this payment settled. It
 * suspends on its own, with nothing in its place.
 */
export function PaymentBillProgress(props: {
  readonly billId: BillId
  readonly paymentId: PaymentId
}) {
  return (
    <Suspense fallback={null}>
      <BillProgress {...props} />
    </Suspense>
  )
}

function BillProgress({
  billId,
  paymentId,
}: {
  readonly billId: BillId
  readonly paymentId: PaymentId
}) {
  usePreloadEvoluQueries(
    useMemo(
      () => paymentBillCardQueries(billId, paymentId),
      [billId, paymentId]
    )
  )
  const { t } = useTranslation()
  const locale = useLocale()
  const [bill] = useEvoluQuery(billByIdQuery(billId)).data
  const summaries = useBillLineSummaries(billId)
  const billStatus = useBillStatus(billId)
  const { claimedSum, coverage } = useBillCoverage(billId)
  const frozenLines = usePaymentLineSummaries(paymentId)
  // `null` when the payment predates the frozen snapshot.
  const lineDiff = useMemo(
    () =>
      frozenLines === null
        ? null
        : deriveBillLineSummaryDiff(frozenLines, summaries),
    [frozenLines, summaries]
  )
  const claimedPayments = useEvoluQuery(
    claimedPaymentsByBillIdQuery(billId)
  ).data

  // The bill row is gone or still syncing: the payment stands without it.
  if (bill === undefined || billStatus === undefined) return null

  const totalAmount = deriveBillSummaryTotal(summaries)
  const otherClaimedPaymentIds = [
    ...new Set(claimedPayments.map((payment) => payment.id)),
  ].filter((id) => id !== paymentId)
  const notice = derivePaymentBillCoverageNotice({
    coverage,
    claimedSum,
    lineDiff,
    otherClaimedPaymentCount: otherClaimedPaymentIds.length,
  })
  // A bill paid in parts is progress, not a problem; one whose lines
  // changed since this payment keeps the warning listing the changes.
  const partlyPaid = notice.warning === "underpaid" && !notice.hasLineDiff
  const warning = partlyPaid ? null : notice.warning
  if (!partlyPaid && warning === null && !billStatus.hasCancellationCollision)
    return null
  return (
    <YStack gap={16}>
      {partlyPaid ? (
        <Card>
          <CardContent gap={12}>
            <XStack items="center" justify="space-between" gap={8}>
              <Text
                flex={1}
                minW={0}
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
              >
                {bill.label ??
                  t("bill.list.label", { number: bill.displayNumber })}
              </Text>
              <BillStatusBadge
                status={billStatus.status}
                label={t(billStatusLabelKey[billStatus.status])}
              />
            </XStack>
            <PaidProgress
              paid={claimedSum}
              total={totalAmount}
              currency={bill.currency}
            >
              <Button
                variant="outline"
                iconEnd={ChevronRight}
                label={t("paymentDetail.bill.open")}
                onPress={() => openBill(billId)}
              />
            </PaidProgress>
          </CardContent>
        </Card>
      ) : null}

      {warning === null ? null : (
        <BillCoverageWarning
          coverage={warning}
          expectedAmount={totalAmount}
          claimedSum={claimedSum}
          currency={bill.currency}
          reason={notice.reason satisfies BillCoverageMismatchReason | null}
        >
          {notice.reason === "multiplePayments"
            ? otherClaimedPaymentIds.map((otherPaymentId, index) => (
                <Button
                  size="lg"
                  key={otherPaymentId}
                  variant="outline"
                  label={
                    otherClaimedPaymentIds.length > 1
                      ? t("bill.collision.viewPayment.numbered", {
                          number: index + 1,
                        })
                      : t("bill.collision.viewPayment")
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/activity/[paymentId]",
                      params: { paymentId: otherPaymentId },
                    })
                  }
                />
              ))
            : null}
          {notice.hasLineDiff && lineDiff !== null ? (
            <YStack gap="1">
              <Text fontWeight="600">
                {t("paymentDetail.bill.coverage.changesTitle")}
              </Text>
              {lineDiff.removed.map((summary) => (
                <DetailRow
                  key={summary.id}
                  label={`− ${nameWithQuantity(summary, t, locale)}`}
                  value={formatMoney(
                    {
                      value: summary.totalAmount,
                      currency: summary.currency,
                    },
                    locale
                  )}
                />
              ))}
              {lineDiff.added.map((summary) => (
                <DetailRow
                  key={summary.id}
                  label={`+ ${nameWithQuantity(summary, t, locale)}`}
                  value={formatMoney(
                    {
                      value: summary.totalAmount,
                      currency: summary.currency,
                    },
                    locale
                  )}
                />
              ))}
              {lineDiff.changed.map(({ before, after }) => (
                <DetailRow
                  key={after.id}
                  label={after.name}
                  value={`${formatMoney(
                    { value: before.totalAmount, currency: before.currency },
                    locale
                  )} → ${formatMoney(
                    { value: after.totalAmount, currency: after.currency },
                    locale
                  )}`}
                />
              ))}
            </YStack>
          ) : null}
        </BillCoverageWarning>
      )}

      {billStatus.hasCancellationCollision ? (
        <CollisionAlert
          title={t("bill.collision.title")}
          description={t("bill.collision.description")}
        >
          <BillCancellationCollisionActions billId={billId} />
        </CollisionAlert>
      ) : null}
    </YStack>
  )
}

interface PaidLinesProps {
  readonly paymentId: PaymentId
  readonly billId: BillId | null
  readonly tipAmount: NonNegativeInteger
  readonly amount: PaymentDetailRow["amount"]
  readonly currency: PaymentDetailRow["currency"]
}

/**
 * What this payment paid for: the bill's lines frozen when it was made
 * (payment lines), its tip, the VAT recap and its amount as the total. The
 * snapshot is the whole bill's, so when its lines and the tip do not add up
 * to the amount (a part of the bill) the block is the bill at the payment,
 * its total, then the tip and what this payment paid. A payment from before
 * the snapshot shows its bill's current lines the same way, saying so; one
 * with neither shows nothing. A keypad sale's lines (payment/0040) are
 * what it sold. It suspends on its own, with nothing in its place.
 */
export function PaymentPaidLines(props: PaidLinesProps) {
  return (
    <Suspense fallback={null}>
      <PaidLines {...props} />
    </Suspense>
  )
}

function PaidLines(props: PaidLinesProps) {
  const { paymentId, billId } = props
  usePreloadEvoluQueries(
    useMemo(
      () => [
        ...billLineSummaryDiffQueries(paymentId),
        taxRatesQuery,
        ...(billId === null
          ? [keypadSaleLinesByPaymentIdQuery(paymentId)]
          : billStateQueries(billId)),
      ],
      [paymentId, billId]
    )
  )
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const frozenLines = usePaymentLineSummaries(paymentId)
  if (frozenLines !== null)
    return (
      <PaidLinesCard
        {...props}
        summaries={frozenLines}
        // The VAT this payment was made with: its frozen lines and their
        // frozen discount shares (catalog/0003).
        taxRecapRows={calculateTaxRecap(frozenLines, taxRates)}
        live={false}
      />
    )
  if (billId === null) return <KeypadSalePaidLines {...props} />
  return <LiveBillPaidLines {...props} billId={billId} />
}

/** A keypad sale's lines (payment/0040); nothing for one that kept none. */
function KeypadSalePaidLines(props: PaidLinesProps) {
  const lines = useEvoluQuery(
    keypadSaleLinesByPaymentIdQuery(props.paymentId)
  ).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  if (lines.length === 0) return null
  return (
    <PaidLinesCard
      {...props}
      summaries={lines}
      taxRecapRows={calculateTaxRecap(lines, taxRates)}
      live={false}
    />
  )
}

/** A payment from before the snapshot: its bill's live lines stand in. */
function LiveBillPaidLines(
  props: PaidLinesProps & { readonly billId: BillId }
) {
  const summaries = useBillLineSummaries(props.billId)
  const taxRates = useEvoluQuery(taxRatesQuery).data
  return (
    <PaidLinesCard
      {...props}
      summaries={summaries}
      taxRecapRows={calculateTaxRecap(allocateDiscount(summaries), taxRates)}
      live
    />
  )
}

function PaidLinesCard({
  summaries,
  taxRecapRows,
  live,
  billId,
  tipAmount,
  amount,
  currency,
}: PaidLinesProps & {
  readonly summaries: ReadonlyArray<BillLinesRow>
  readonly taxRecapRows: ReadonlyArray<TaxRecapRow>
  /** The bill's current lines, not the payment's own. */
  readonly live: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = (value: Integer) => formatMoney({ value, currency }, locale)
  const linesTotal = deriveBillSummaryTotal(summaries)
  const paidWhole = !live && linesTotal + tipAmount === amount
  const tipRow =
    tipAmount > 0 ? (
      <DetailRow
        label={t("paymentDetail.tipAmount")}
        value={money(tipAmount)}
      />
    ) : null
  return (
    <Section
      title={t(
        billId === null
          ? "paymentDetail.paidLines.soldTitle"
          : paidWhole
            ? "paymentDetail.paidLines.title"
            : "paymentDetail.paidLines.billTitle"
      )}
    >
      <Card>
        <CardContent gap={12}>
          {live ? (
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("paymentDetail.paidLines.liveNote")}
            </Text>
          ) : null}
          <BillLines
            summaries={summaries}
            emptyMessage={t("paymentDetail.bill.empty")}
          />
          {paidWhole ? tipRow : null}
          {hasTaxableLines(taxRecapRows) ? (
            <>
              <Separator />
              <TaxRecap rows={taxRecapRows} currency={currency} />
            </>
          ) : null}
          <Separator />
          {paidWhole ? (
            <DetailRow
              emphasize
              label={t("paymentDetail.bill.total")}
              value={money(amount)}
            />
          ) : (
            <>
              <DetailRow
                label={t("paymentDetail.bill.total")}
                value={money(linesTotal)}
              />
              {tipRow}
              <DetailRow
                emphasize
                label={t("paymentDetail.paidLines.thisPayment")}
                value={money(amount)}
              />
            </>
          )}
        </CardContent>
      </Card>
    </Section>
  )
}
