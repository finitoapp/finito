import type { InferRow } from "@evolu/common"
import { billStatusLabelKey } from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { nextMidnight, useNow } from "@payky/app-shared/use-now"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import {
  type BillCoverage,
  BillId,
  type BillStatus,
} from "@payky/core/modules/bill/bill-types"
import { eetSalesByBillIdQuery } from "@payky/core/modules/eet/eet-queries"
import { paymentsWithClaimsByBillIdQuery } from "@payky/core/modules/payment/payment-queries"
import { derivePaymentStatus } from "@payky/core/modules/payment/payment-status-utils"
import { refundSummariesByBillIdQuery } from "@payky/core/modules/refund/refund-queries"
import { Integer } from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { isSameDay } from "date-fns"
import { router, useLocalSearchParams } from "expo-router"
import { Suspense, useMemo } from "react"
import { Text, XStack, YStack } from "tamagui"
import { AmountFigure } from "../../components/amount-figure.tsx"
import { CollisionAlert } from "../../components/collision-alert.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney, formatMoneyParts } from "../../lib/format-money.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { fontSize } from "../../theme/tokens.ts"
import { BillCancellationCollisionActions } from "../shared/bill-cancellation-collision-actions.tsx"
import { formatDetailWhen } from "../shared/format-detail-when.ts"
import { billStateQueries, useBillStatus } from "../shared/use-bill-state.ts"
import { usePreloadBill } from "../shared/use-preload-bill.ts"
import { BillFacts } from "./bill-detail-facts.tsx"
import { BillHistory, BillTechnical } from "./bill-detail-history.tsx"
import { BillItems, BillPayments } from "./bill-detail-payments.tsx"
import {
  BillCoverageWarning,
  DetailFooter,
  DetailMenu,
  DetailScreen,
  PaidProgress,
} from "./detail-parts.tsx"
import { PaymentDetailSkeleton } from "./payment-detail-page.tsx"
import { useBillCoverage } from "./use-bill-detail-data.ts"

type BillRow = InferRow<ReturnType<typeof billByIdQuery>>

/** `/activity/bills/[billId]`: one bill, read-only. */
export function BillDetailPage() {
  const { t } = useTranslation()
  const { billId } = useLocalSearchParams<{ billId: string }>()
  const parsed = BillId.safeParse(billId)

  if (!parsed.success)
    return (
      <DetailScreen title={t("billDetail.title")}>
        <NotFoundCard messageKey="billDetail.invalidId" />
      </DetailScreen>
    )

  return (
    <Suspense
      fallback={
        <DetailScreen title={t("billDetail.title")}>
          <PaymentDetailSkeleton />
        </DetailScreen>
      }
    >
      <BillDetail billId={parsed.data} />
    </Suspense>
  )
}

function BillDetail({ billId }: { readonly billId: BillId }) {
  usePreloadEvoluQueries(
    useMemo(
      () => [
        ...billStateQueries(billId),
        tablesQuery,
        taxRatesQuery,
        paymentsWithClaimsByBillIdQuery(billId),
        refundSummariesByBillIdQuery(billId),
        eetSalesByBillIdQuery(billId),
      ],
      [billId]
    )
  )
  const { t } = useTranslation()
  const [bill] = useEvoluQuery(billByIdQuery(billId)).data
  const billStatus = useBillStatus(billId)
  const preloadBill = usePreloadBill()
  const { billTotal, claimedSum, coverage } = useBillCoverage(billId)

  // A deleted or never-synced id: the same page, not an error.
  if (bill === undefined || billStatus === undefined)
    return (
      <DetailScreen title={t("billDetail.title")}>
        <NotFoundCard messageKey="billDetail.notFound" />
      </DetailScreen>
    )

  const isOpen = billStatus.status === "open"
  // A bill paid in parts is progress; an overpaid one keeps the warning.
  const showProgress =
    coverage === "underpaid" ||
    (isOpen && coverage !== "overpaid" && billTotal > 0)

  return (
    <DetailScreen
      title={bill.label ?? t("bill.list.label", { number: bill.displayNumber })}
      endAddon={<DetailMenu id={billId} />}
      footer={
        isOpen ? (
          <DetailFooter>
            <Button
              size="lg"
              w="100%"
              label={t("billDetail.backToBill")}
              onPress={() => {
                preloadBill(billId)
                router.push({ pathname: "/bill", params: { billId } })
              }}
            />
          </DetailFooter>
        ) : undefined
      }
    >
      <YStack gap={16}>
        <BillHero
          billId={billId}
          bill={bill}
          total={billTotal}
          coverage={coverage}
          hasCancellationCollision={billStatus.hasCancellationCollision}
          status={billStatus.status}
        />

        {billStatus.hasCancellationCollision ? (
          <CollisionAlert
            title={t("bill.collision.title")}
            description={t("bill.collision.description")}
          >
            <BillCancellationCollisionActions billId={billId} />
          </CollisionAlert>
        ) : null}

        {showProgress ? (
          <Card>
            <CardContent>
              <PaidProgress
                paid={claimedSum}
                total={billTotal}
                currency={bill.currency}
              />
            </CardContent>
          </Card>
        ) : null}
        {coverage === "overpaid" ? (
          <BillCoverageWarning
            coverage="overpaid"
            expectedAmount={billTotal}
            claimedSum={claimedSum}
            currency={bill.currency}
          />
        ) : null}

        {/* Each block that reads queries of its own waits alone, not with the screen. */}
        <Suspense fallback={null}>
          <BillFacts billId={billId} bill={bill} billStatus={billStatus} />
        </Suspense>
        <Suspense fallback={null}>
          <BillPayments
            billId={billId}
            billStatus={billStatus.status}
            currency={bill.currency}
            claimedSum={claimedSum}
          />
        </Suspense>
        <Suspense fallback={null}>
          <BillItems billId={billId} currency={bill.currency} />
        </Suspense>
        <Suspense fallback={null}>
          <BillHistory billId={billId} bill={bill} />
        </Suspense>
        <BillTechnical bill={bill} />
      </YStack>
    </DetailScreen>
  )
}

/**
 * The bill at a glance, centered and on no card: its status as a pill, its
 * total, and one muted line of its table, when it was open and its payments.
 */
function BillHero({
  billId,
  bill,
  total,
  coverage,
  hasCancellationCollision,
  status,
}: {
  readonly billId: BillId
  readonly bill: BillRow
  readonly total: Integer
  readonly coverage: BillCoverage
  readonly hasCancellationCollision: boolean
  readonly status: BillStatus
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const now = useNow((at) => [nextMidnight(at)])
  const tables = useEvoluQuery(tablesQuery).data
  const payments = useEvoluQuery(paymentsWithClaimsByBillIdQuery(billId)).data
  const headline = formatMoneyParts(
    { value: total, currency: bill.currency },
    locale
  )
  const when = (value: string | number) =>
    formatDetailWhen(new Date(value), now, t, locale)

  // A paid payment's status does not depend on the clock.
  const tip = payments
    .filter(
      (payment) =>
        derivePaymentStatus({
          canceledAt: payment.canceledAt,
          confirmedPaidAt: payment.confirmedPaidAt,
          expiresAt: payment.expiresAt,
          hasActiveClaim: payment.claimedTransactions.length > 0,
          now,
        }) === "paid"
    )
    .reduce((sum, payment) => sum + payment.receivedTipAmount, 0)
  const createdAt = new Date(bill.createdAt)
  const span =
    status === "open"
      ? t("billDetail.hero.opened", { time: when(bill.createdAt) })
      : status === "canceled" && bill.canceledAt !== null
        ? t("billDetail.hero.canceled", { time: when(bill.canceledAt) })
        : status === "closed" && bill.closedAt !== null
          ? t("billDetail.hero.range", {
              from: when(bill.createdAt),
              to: isSameDay(createdAt, new Date(bill.closedAt))
                ? formatTime(new Date(bill.closedAt), locale)
                : when(bill.closedAt),
            })
          : when(bill.createdAt)
  const subline = [
    bill.tableId === null
      ? t("billDetail.noTable")
      : (tables.find((candidate) => candidate.id === bill.tableId)?.name ??
        t("billDetail.emptyValue")),
    span,
    tip > 0
      ? t("billDetail.hero.tip", {
          amount: formatMoney(
            { value: Integer(tip), currency: bill.currency },
            locale
          ),
        })
      : null,
  ]
    .filter((part) => part !== null)
    .join(" · ")
  const tone: { readonly bg: ThemeColor; readonly color: ThemeColor } =
    hasCancellationCollision
      ? { bg: "warning-10", color: "warning" }
      : status === "closed" && coverage === "paid"
        ? { bg: "success-10", color: "success" }
        : { bg: "neutral-soft", color: "muted-foreground" }

  return (
    <YStack items="center" gap={12} py={8}>
      {/* A row centers the badge, which aligns itself to the start. */}
      <XStack justify="center">
        <Badge
          variant="secondary"
          bg={tone.bg}
          labelColor={tone.color}
          label={
            hasCancellationCollision
              ? t("billDetail.hero.needsDecision")
              : t(billStatusLabelKey[status])
          }
        />
      </XStack>
      <AmountFigure
        size="xl"
        align="center"
        number={headline.number}
        unit={headline.unit}
        unitFirst={headline.unitFirst}
        label={headline.text}
      />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
        text="center"
      >
        {subline}
      </Text>
    </YStack>
  )
}
