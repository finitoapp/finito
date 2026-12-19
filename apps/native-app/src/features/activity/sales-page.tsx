import {
  derivePaymentHistoryRowState,
  formatActivityDayTotal,
  type PaymentHistoryRow,
  type PaymentHistoryRowState,
  paymentHistoryIssueLabelKeys,
  refundBadgeLabel,
  summarizeBillHistoryRow,
  sumSettledTips,
} from "@payky/app-shared/activity-history"
import {
  paymentMethodShortLabelKey,
  paymentStatusLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { formatElapsed } from "@payky/app-shared/format-elapsed"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { documentMarkLabelKeys } from "@payky/app-shared/payment-documents"
import { useNow } from "@payky/app-shared/use-now"
import type { AccountTransactionKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import {
  discardedSaleBillIdsQuery,
  openSaleBillIdsQuery,
  saleListPageQuery,
  salePaymentsSinceQuery,
} from "@payky/core/modules/bill/sale-list-queries"
import {
  calculateBillLineSummaries,
  deriveBillSummaryStats,
} from "@payky/core/modules/bill-line/bill-line-utils"
import {
  awaitingMoneyWindowDays,
  paymentIdsAwaitingMoneyQuery,
} from "@payky/core/modules/payment/payment-links-queries"
import { paymentsOfSalesQuery } from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundSummariesQuery } from "@payky/core/modules/refund/refund-queries"
import { summarizeRefundsByPayment } from "@payky/core/modules/refund/refund-utils"
import {
  Integer,
  NonNegativeInteger,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import { isSameDay, startOfDay } from "date-fns"
import { router, useLocalSearchParams } from "expo-router"
import Download from "lucide-react-native/icons/download"
import { type ReactNode, Suspense, useDeferredValue, useState } from "react"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../hooks/use-infinite-evolu-query.ts"
import {
  minuteOf,
  salesListQueries,
  salesOfPageQueries,
} from "../../hooks/use-preload-activity.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { useDocumentsOverview } from "../shared/use-documents-overview.ts"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  type ActivityColumn,
  type ActivityGroup,
  ActivityList,
  type ActivityPill,
  ActivityPills,
  type ActivityRowData,
} from "./activity-parts.tsx"
import {
  billAttention,
  billAttentionLabelKeys,
  billAttentionTones,
} from "./bill-attention.ts"
import { paymentHref } from "./closing-view.ts"
import { SalesExportDialog } from "./export-dialog.tsx"
import {
  type PaymentAttention,
  paidByMethod,
  paymentAttention,
} from "./payment-attention.ts"
import {
  billPaymentRows,
  billSaleAttention,
  paymentAttentionUnderBill,
  paymentsOfDay,
  resolveSaleFilter,
  type SaleAttention,
  type SaleFilter,
  type SaleFilterIds,
  saleAsksToAct,
  saleAttentionKey,
  saleFilters,
  saleListFilterOf,
  salesOfPage,
} from "./sales.ts"
import { usePreloadPaymentDetail } from "./use-preload-payment-detail.ts"

/**
 * Activity's sales list, its index under `ActivityLayout`'s header and tabs:
 * one row per sale, a bill with its payments or a keypad payment. Its rows
 * wait behind the list's skeleton, so the tab opens on the header and tabs
 * at once rather than on an empty screen.
 */
export function SalesPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <Sales />
    </Suspense>
  )
}

const saleFilterLabelKeys = {
  all: "paymentHistory.filter.all",
  missingDocument: "activity.filter.missingDocument",
  missingMoney: "activity.filter.missingMoney",
  refunded: "activity.filter.refunded",
  open: "activity.filter.open",
  discarded: "activity.filter.discarded",
} as const satisfies Record<SaleFilter, TranslationKey>

/** A payment of the list with what its row derives from it. */
interface PaymentEntry {
  readonly payment: PaymentHistoryRow
  readonly state: PaymentHistoryRowState
  readonly attention: ReadonlyArray<PaymentAttention>
}

/** The methods that settled a payment, each once. */
const kindsOf = (
  payment: PaymentHistoryRow
): ReadonlyArray<AccountTransactionKind> => [
  ...new Set(
    payment.ownClaimedTransactions.map(
      (transaction) => transaction.transactionKind
    )
  ),
]

function CellText({
  children,
  muted = false,
  pl,
}: {
  readonly children: ReactNode
  readonly muted?: boolean
  readonly pl?: number
}) {
  return (
    <Text
      numberOfLines={1}
      pl={pl}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color={muted ? "muted-foreground" : "color"}
    >
      {children}
    </Text>
  )
}

/** The methods that settled a payment, each its icon and short name. */
function Methods({
  kinds,
  isVoid,
}: {
  readonly kinds: ReadonlyArray<AccountTransactionKind>
  readonly isVoid: boolean
}) {
  const { t } = useTranslation()
  return (
    <XStack items="center" gap={8} minW={0}>
      {kinds.map((kind) => (
        <XStack key={kind} items="center" gap={6} shrink={1}>
          <Icon
            icon={paymentMethodIcon[kind]}
            size={16}
            color="muted-foreground"
          />
          <CellText muted={isVoid}>
            {t(paymentMethodShortLabelKey[kind])}
          </CellText>
        </XStack>
      ))}
    </XStack>
  )
}

/** A method cell: its methods, or a dash while nothing settled it. */
const methodsCell = (
  kinds: ReadonlyArray<AccountTransactionKind>,
  isVoid: boolean
): ReactNode =>
  kinds.length === 0 ? "—" : <Methods kinds={kinds} isVoid={isVoid} />

/** The amount, bold or struck through, over its tip. */
function Amount({
  amount,
  tip,
  isVoid,
}: {
  readonly amount: string
  readonly tip: string | null
  readonly isVoid: boolean
}) {
  return (
    <YStack items="flex-end" gap={2}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={isVoid ? fontWeight.normal : fontWeight.bold}
        fontVariant={["tabular-nums"]}
        color={isVoid ? "muted-foreground" : "color"}
        textDecorationLine={isVoid ? "line-through" : "none"}
      >
        {amount}
      </Text>
      {tip === null ? null : (
        <Text
          numberOfLines={1}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {tip}
        </Text>
      )}
    </YStack>
  )
}

/** The sale's title, its table muted after it. */
function Title({
  title,
  tableName,
  isVoid,
}: {
  readonly title: string
  readonly tableName: string | null
  readonly isVoid: boolean
}) {
  return (
    <Text
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color={isVoid ? "muted-foreground" : "color"}
    >
      <Text fontWeight={isVoid ? fontWeight.normal : fontWeight.semibold}>
        {title}
      </Text>
      {tableName === null ? null : (
        <Text color="muted-foreground">{` · ${tableName}`}</Text>
      )}
    </Text>
  )
}

function Sales() {
  const { t } = useTranslation()
  const locale = useLocale()
  const preloadPaymentDetail = usePreloadPaymentDetail()
  const minute = minuteOf(new Date())
  usePreloadEvoluQueries(salesListQueries(minute))
  const { marks: documentMarks } = useDocumentsOverview()
  const refunds = useEvoluQuery(refundSummariesQuery).data
  const refundsByPayment = summarizeRefundsByPayment(refunds)
  const filter = resolveSaleFilter(
    useLocalSearchParams<{ filter?: string }>().filter
  )
  // Open and Discarded only seek their bills while chosen: the chips count
  // nothing (navigation/0023).
  const openBills = useOptionalEvoluQuery(
    filter === "open" ? openSaleBillIdsQuery : null
  ).data
  // Missing money and Discarded look back 40 days from this minute
  // (navigation/0021, navigation/0023). Deferred, so a new minute keeps the
  // list on screen while their queries load instead of suspending it.
  const discardedBills = useOptionalEvoluQuery(
    useDeferredValue(
      filter === "discarded" ? discardedSaleBillIdsQuery(minute) : null
    )
  ).data
  const awaitingMoney = useEvoluQuery(
    useDeferredValue(paymentIdsAwaitingMoneyQuery(minute))
  ).data
  // Each filter seeks its sales by the ids it holds (tax-document/0027
  // opens the missing documents with `?filter=undecided`).
  const filterIds: SaleFilterIds = {
    missingDocument: [...documentMarks]
      .filter(([, mark]) => mark === "waits" || mark === "undecided")
      .map(([id]) => id),
    missingMoney: awaitingMoney.map((row) => row.id),
    refunded: [...refundsByPayment.keys()],
    open: openBills.map((row) => row.id),
    discarded: discardedBills.map((row) => row.id),
  }
  const listFilter = saleListFilterOf(filter, filterIds)
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [JSON.stringify(listFilter)],
    (limit) => saleListPageQuery(limit, listFilter)
  )
  // Deferred, so a new sale or page keeps the list on screen while its rows
  // load; `salesOfPage` leaves out the sales still without them.
  const [billsQuery, paymentsQuery] = salesOfPageQueries(rows)
  const deferredBillsQuery = useDeferredValue(billsQuery)
  const deferredPaymentsQuery = useDeferredValue(paymentsQuery)
  usePreloadEvoluQueries([deferredBillsQuery, deferredPaymentsQuery])
  const bills = useEvoluQuery(deferredBillsQuery).data
  const payments = useEvoluQuery(deferredPaymentsQuery).data
  const sales = salesOfPage({ page: rows, bills, payments })
  // Every payment made since the oldest listed day, so a day's totals count
  // the payments made that day, wherever their sales' rows stand
  // (`paymentsOfDay`). A filtered list draws no totals, so it reads today's
  // alone. Deferred, so a page reaching an older day keeps the list on screen.
  const oldest = filter === "all" ? rows.at(-1) : undefined
  const since = useDeferredValue(
    TimestampMs(
      startOfDay(
        oldest === undefined ? new Date() : new Date(oldest.createdAt)
      ).getTime()
    )
  )
  const made = useEvoluQuery(salePaymentsSinceQuery(since)).data
  // The payments made on those days whose sales are not on the page: a tab
  // opened on an earlier day than the page reaches.
  const pageBills = new Set(rows.map((row) => row.billId))
  const pagePayments = new Set(rows.map((row) => row.paymentId))
  const others =
    filter === "all"
      ? made
          .filter((payment) =>
            payment.billId === null
              ? !pagePayments.has(payment.id)
              : !pageBills.has(payment.billId)
          )
          .map((payment) => payment.id)
      : []
  const otherPayments = useOptionalEvoluQuery(
    useDeferredValue(
      others.length === 0 ? null : paymentsOfSalesQuery(others, [])
    )
  ).data
  const loadedPayments = new Map(
    [...payments, ...otherPayments].map((payment) => [payment.id, payment])
  )
  // Nothing writes a row when a payment expires, so the clock has to tick on
  // its own or a listed pending payment never becomes Expired; it also ticks
  // each minute while money is awaited, so the wait's length keeps up.
  const now = useNow([
    ...payments.map((payment) => payment.expiresAt),
    awaitingMoney.length === 0
      ? null
      : TimestampMs(minuteOf(new Date()) + 60_000),
  ])
  const money = (value: number, currency: PaymentHistoryRow["currency"]) =>
    formatMoney({ value: Integer(value), currency }, locale)

  const columns: ReadonlyArray<ActivityColumn> = [
    {
      key: "time",
      label: t("activity.columns.time"),
      flex: 0.8,
      emphasis: "muted",
    },
    { key: "sale", label: t("activity.columns.sale"), flex: 2.4 },
    { key: "method", label: t("activity.columns.paidBy"), flex: 1.5 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.3,
      align: "end",
    },
    { key: "attention", label: t("activity.columns.attention"), flex: 2.6 },
  ]

  /** What a payment's row says needs attention, as its pill. */
  const paymentPill = (
    paymentId: PaymentId,
    attention: PaymentAttention
  ): Omit<ActivityPill, "id"> => {
    switch (attention.type) {
      case "awaitingMoney":
        return {
          label: t("activity.attention.awaitingMoney", {
            elapsed: formatElapsed(attention.elapsedMs, locale),
          }),
          // Past the Missing money filter's window it is no longer a task.
          tone: attention.stale ? "muted" : "attention",
        }
      case "missingDocument":
        return {
          label: t("activity.attention.missingDocument"),
          tone: "attention",
        }
      case "documentMark":
        return {
          label: t(documentMarkLabelKeys[attention.mark]),
          tone: "attention",
        }
      case "issue":
        return {
          label: t(paymentHistoryIssueLabelKeys[attention.issue]),
          tone: "attention",
        }
      case "refunded":
        return {
          label:
            refundBadgeLabel(refundsByPayment.get(paymentId), t, (value) =>
              formatMoney(value, locale)
            ) ?? "",
          tone: "neutral",
        }
      case "ended":
        return {
          label: t(paymentStatusLabelKey[attention.status]),
          tone: "muted",
        }
    }
  }

  const salePill = (attention: SaleAttention): ActivityPill => ({
    id: saleAttentionKey(attention),
    ...(attention.source === "bill"
      ? {
          label: t(billAttentionLabelKeys[attention.item]),
          tone: billAttentionTones[attention.item],
        }
      : paymentPill(attention.paymentId, attention.item)),
  })

  const paymentEntry = (payment: PaymentHistoryRow): PaymentEntry => {
    const state = derivePaymentHistoryRowState(payment, now)
    return {
      payment,
      state,
      attention: paymentAttention({
        state,
        documentMark: documentMarks.get(payment.id),
        // A refund of the tip alone leaves the payment's own amount whole,
        // so it has no badge to show.
        refunded:
          refundBadgeLabel(refundsByPayment.get(payment.id), t, (value) =>
            formatMoney(value, locale)
          ) !== null,
        createdAt: payment.createdAt,
        now,
      }),
    }
  }

  const entries = sales.map((sale) => {
    if (sale.type === "payment") {
      const entry = paymentEntry(sale.payment)
      return {
        type: "payment" as const,
        createdAt: sale.payment.createdAt,
        payments: [entry],
        attention: entry.attention.map(
          (item): SaleAttention => ({
            source: "payment",
            paymentId: sale.payment.id,
            item,
          })
        ),
      }
    }
    const summary = summarizeBillHistoryRow(sale.bill)
    const paymentEntries = sale.payments.map(paymentEntry)
    return {
      type: "bill" as const,
      bill: sale.bill,
      summary,
      createdAt: sale.bill.createdAt,
      payments: paymentEntries,
      attention: billSaleAttention(
        billAttention(summary),
        paymentEntries.map((entry) => ({
          id: entry.payment.id,
          attention: entry.attention,
        }))
      ),
    }
  })
  type Entry = (typeof entries)[number]

  const tipOf = (payment: PaymentHistoryRow) =>
    payment.tipAmount > 0
      ? t("paymentHistory.tip", {
          amount: money(payment.tipAmount, payment.currency),
        })
      : null

  /**
   * A payment's time, with its date before it when it was made on another
   * day than its bill was opened, which names the bill's card.
   */
  const timeOnDay = (createdAt: string, billCreatedAt: string) => {
    const date = new Date(createdAt)
    const time = formatTime(date, locale)
    return isSameDay(date, new Date(billCreatedAt))
      ? time
      : `${new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "numeric",
        }).format(date)} ${time}`
  }

  /** A keypad payment's row, as the payments list drew it. */
  const keypadRow = (
    { payment, state }: PaymentEntry,
    pills: ReadonlyArray<ActivityPill>
  ): ActivityRowData => {
    const amount = money(payment.amount, payment.currency)
    const time = formatTime(new Date(payment.createdAt), locale)
    const kinds = kindsOf(payment)
    const tip = tipOf(payment)
    const title = t("activity.sales.keypad")
    return {
      id: payment.id,
      title,
      time,
      details: [
        kinds.map((kind) => t(paymentMethodShortLabelKey[kind])).join(", "),
        tip,
      ].filter((part): part is string => part !== null && part !== ""),
      methodKinds: kinds,
      pills,
      amount,
      isVoid: state.isVoid,
      cells: {
        time,
        sale: <Title title={title} tableName={null} isVoid={state.isVoid} />,
        method: methodsCell(kinds, state.isVoid),
        amount: <Amount amount={amount} tip={tip} isVoid={state.isVoid} />,
        attention: <ActivityPills pills={pills} />,
      },
      href: paymentHref(payment.id),
      onOpen: () => preloadPaymentDetail(payment.id, payment.billId),
    }
  }

  /**
   * A payment of a split bill, or a bill's one failed attempt, under the
   * bill's row in a table (`billPaymentRows`): its time where the bill's
   * title stands, dated when it is not the bill's day, its method when money
   * came for it ("—" for an attempt, whose row holds no method), its amount
   * and its own pills.
   */
  const subRow =
    (billCreatedAt: string) =>
    ({ payment, state, attention }: PaymentEntry) => {
      const time = timeOnDay(payment.createdAt, billCreatedAt)
      const amount = money(payment.amount, payment.currency)
      const pills = paymentAttentionUnderBill(attention).map((item) =>
        salePill({ source: "payment", paymentId: payment.id, item })
      )
      return {
        id: payment.id,
        title: time,
        time,
        details: [],
        methodKinds: kindsOf(payment),
        pills,
        amount,
        isVoid: state.isVoid,
        indent: true,
        tableOnly: true,
        cells: {
          // The indent's arrow, in the time column.
          time: "",
          sale: (
            <CellText muted pl={16}>
              {time}
            </CellText>
          ),
          method: methodsCell(kindsOf(payment), state.isVoid),
          amount: (
            <Amount
              amount={amount}
              tip={tipOf(payment)}
              isVoid={state.isVoid}
            />
          ),
          attention: <ActivityPills pills={pills} />,
        },
        href: paymentHref(payment.id),
        onOpen: () => preloadPaymentDetail(payment.id, payment.billId),
      } satisfies ActivityRowData
    }

  /** A bill's row, then the payments `billPaymentRows` draws under it. */
  const billRows = (
    { bill, summary, payments: billPayments }: Extract<Entry, { type: "bill" }>,
    pills: ReadonlyArray<ActivityPill>
  ): ReadonlyArray<ActivityRowData> => {
    const time = formatTime(new Date(bill.createdAt), locale)
    const tips = sumSettledTips(bill)
    const tip =
      tips > 0
        ? t("billHistory.tip", {
            amount: formatMoney(
              { value: NonNegativeInteger(tips), currency: bill.currency },
              locale
            ),
          })
        : null
    const title =
      bill.label ?? t("bill.list.label", { number: bill.displayNumber })
    const amount = formatMoney(
      { value: summary.billTotal, currency: bill.currency },
      locale
    )
    // A canceled bill whose money arrived anyway is not void — striking its
    // total through would hide exactly that.
    const isVoid =
      summary.status === "canceled" && !summary.hasCancellationCollision
    // Split and the method go by the payments that took money or wait for
    // it; an attempt that took none is a sub-row at most.
    const { counted, split, subRows } = billPaymentRows(billPayments)
    const [first] = counted
    const only = split ? undefined : first
    // When the one payment was made on another day than the bill was
    // opened, its date and time.
    const paidAt =
      only === undefined ||
      isSameDay(new Date(only.payment.createdAt), new Date(bill.createdAt))
        ? null
        : timeOnDay(only.payment.createdAt, bill.createdAt)
    const methodLabel = (payment: PaymentHistoryRow) =>
      kindsOf(payment)
        .map((kind) => t(paymentMethodShortLabelKey[kind]))
        .join(", ")
    const methods =
      counted.length === 0
        ? t("tables.tile.itemCount", {
            value: deriveBillSummaryStats(
              calculateBillLineSummaries(bill.lines, bill.items)
            ).itemCount,
          })
        : only === undefined
          ? // "Cash 600 CZK · Card 580 CZK": the phone's row sums them up.
            counted
              .map(({ payment }) =>
                [methodLabel(payment), money(payment.amount, payment.currency)]
                  .filter((part) => part !== "")
                  .join(" ")
              )
              .join(" · ")
          : methodLabel(only.payment)
    const row: ActivityRowData = {
      id: bill.id,
      title: [title, bill.tableName]
        .filter((part) => part !== null)
        .join(" · "),
      time,
      details: [methods, paidAt, tip].filter(
        (part): part is string => part !== null && part !== ""
      ),
      methodKinds: only === undefined ? [] : kindsOf(only.payment),
      pills,
      amount,
      isVoid,
      cells: {
        time,
        sale: (
          <Title title={title} tableName={bill.tableName} isVoid={isVoid} />
        ),
        method: split ? (
          <CellText muted={isVoid}>
            {t("activity.sales.payments", { count: counted.length })}
          </CellText>
        ) : only === undefined ? (
          "—"
        ) : paidAt === null ? (
          methodsCell(kindsOf(only.payment), isVoid)
        ) : (
          <XStack items="center" gap={8} minW={0}>
            {methodsCell(kindsOf(only.payment), isVoid)}
            <CellText muted>{paidAt}</CellText>
          </XStack>
        ),
        amount: <Amount amount={amount} tip={tip} isVoid={isVoid} />,
        attention: <ActivityPills pills={pills} />,
      },
      href: {
        pathname: "/activity/bills/[billId]",
        params: { billId: bill.id },
      },
    }
    return [row, ...subRows.map(subRow(bill.createdAt))]
  }

  const toRows = (entry: Entry): ReadonlyArray<ActivityRowData> => {
    const pills = entry.attention.map(salePill)
    if (entry.type === "bill") return billRows(entry, pills)
    const [keypad] = entry.payments
    return keypad === undefined ? [] : [keypadRow(keypad, pills)]
  }

  const dayGroups = groupByDay(entries, (entry) => new Date(entry.createdAt))
  const groups: ReadonlyArray<ActivityGroup> = dayGroups.map(
    (group, groupIndex) => {
      // The day's payments are those made that day (`paymentsOfDay`), not
      // those of the sales under it: a tab paid after midnight counts on the
      // day it was paid, as in Statistics and the closings. Only paid ones
      // count: a pending, expired or canceled one is money that never
      // arrived. The last group may continue on the next page, so it says
      // nothing it cannot say whole; nor does a filtered list, which holds
      // only some of the day, nor a day whose payments are not all loaded.
      const dayPayments = paymentsOfDay({
        day: group.date,
        since,
        made,
        loaded: loadedPayments,
      })
      const paid = (dayPayments ?? [])
        .filter(
          (payment) =>
            derivePaymentHistoryRowState(payment, now).status === "paid"
        )
        .map((payment) => ({ payment }))
      const isComplete =
        filter === "all" &&
        (!hasMore || groupIndex < dayGroups.length - 1) &&
        dayPayments !== null
      const total =
        formatActivityDayTotal({
          amounts: paid.map(({ payment }) => ({
            value: payment.amount,
            currency: payment.currency,
          })),
          isComplete,
          format: (value) => formatMoney(value, locale),
        }) ?? undefined
      const byMethod = paidByMethod(paid.map(({ payment }) => payment))
      const toResolve = group.items.filter((entry) =>
        entry.attention.some(saleAsksToAct)
      ).length
      return {
        key: group.date.toDateString(),
        date: group.date,
        summary: isComplete
          ? {
              label: t("activity.day.paid", { count: paid.length }),
              total,
            }
          : undefined,
        totals: isComplete
          ? {
              sale: (
                <YStack gap={6}>
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    fontWeight={fontWeight.semibold}
                  >
                    {t("activity.day.total")}
                  </Text>
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {t("activity.day.payments", { count: paid.length })}
                  </Text>
                </YStack>
              ),
              // What came in by method, under the column of methods.
              method:
                byMethod.length === 0 ? (
                  ""
                ) : (
                  <YStack w="100%" gap={6}>
                    {byMethod.map((row) => (
                      <XStack key={`${row.currency}:${row.method}`} gap={8}>
                        <Text
                          flex={1}
                          numberOfLines={1}
                          fontSize={fontSize.sm}
                          lineHeight={fontSize.sm}
                          color="muted-foreground"
                        >
                          {t(
                            row.method === "unknown"
                              ? "stats.methods.unknown"
                              : paymentMethodShortLabelKey[row.method]
                          )}
                        </Text>
                        <Text
                          numberOfLines={1}
                          fontSize={fontSize.sm}
                          lineHeight={fontSize.sm}
                          fontVariant={["tabular-nums"]}
                        >
                          {money(row.amount, row.currency)}
                        </Text>
                      </XStack>
                    ))}
                  </YStack>
                ),
              amount: total ?? "",
              attention:
                toResolve === 0 ? (
                  ""
                ) : (
                  <CellText muted>
                    {t("activity.day.toResolve", { count: toResolve })}
                  </CellText>
                ),
            }
          : undefined,
        rows: group.items.flatMap(toRows),
      }
    }
  )

  return (
    <ActivityList
      groups={groups}
      columns={columns}
      header={
        <YStack gap={8}>
          <XStack items="center" gap={8}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 1, flexShrink: 1 }}
            >
              <XStack>
                <ToggleGroup
                  value={filter}
                  onValueChange={(next) => {
                    router.setParams({
                      filter: next === "all" ? undefined : next,
                    })
                  }}
                  variant="outline"
                >
                  {saleFilters.flatMap((value) => [
                    // Everything, then what waits on someone, then the rest.
                    ...(value === "missingDocument" || value === "refunded"
                      ? [
                          <Separator
                            key={`${value}-rule`}
                            orientation="vertical"
                            my={8}
                          />,
                        ]
                      : []),
                    <ToggleGroupItem
                      key={value}
                      value={value}
                      attention={
                        value === "missingDocument" || value === "missingMoney"
                      }
                      px={12}
                    >
                      {t(saleFilterLabelKeys[value])}
                    </ToggleGroupItem>,
                  ])}
                </ToggleGroup>
              </XStack>
            </ScrollView>
            <SalesExport />
          </XStack>
          {filter === "missingMoney" || filter === "discarded" ? (
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t(
                filter === "missingMoney"
                  ? "activity.filter.missingMoneyWindow"
                  : "activity.filter.discardedWindow",
                { days: awaitingMoneyWindowDays }
              )}
            </Text>
          ) : null}
        </YStack>
      }
      emptyListTitle={t("activity.sales.title")}
      emptyTitle={t("activity.sales.empty.title")}
      emptyDescription={t("activity.sales.empty.description")}
      hasMore={hasMore}
      isPending={isPending}
      loadMore={loadMore}
    />
  )
}

/**
 * The export of sales (closing/0015), behind `stats`, at the end of the
 * filters: it opens on the last month.
 */
function SalesExport() {
  const { t } = useTranslation()
  const { require } = useRequirePermission()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="outline"
        iconStart={Download}
        label={t("activity.salesExport.title")}
        onPress={async () => {
          if (await require("stats", "access.action.exportSales")) setOpen(true)
        }}
      />
      <SalesExportDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
