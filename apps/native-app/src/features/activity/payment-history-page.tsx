import {
  derivePaymentHistoryRowState,
  formatActivityDayTitle,
  type PaymentHistoryRow,
  paymentHistoryIssueLabels,
  resolvePaymentTitle,
} from "@payky/app-shared/activity-history"
import {
  paymentMethodLabelKey,
  paymentStatusLabelKey,
} from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { documentMarkLabelKeys } from "@payky/app-shared/payment-documents"
import { useNow } from "@payky/app-shared/use-now"
import { formatClosingNumber } from "@payky/core/modules/closing/closing-number-utils"
import {
  paymentIdsAwaitingMoneyQuery,
  paymentLinksQuery,
} from "@payky/core/modules/payment/payment-links-queries"
import {
  latestPaymentsAmongQuery,
  latestPaymentsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type {
  PaymentId,
  PaymentStatus,
} from "@payky/core/modules/payment/payment-types"
import { formatPaymentNumber } from "@payky/core/modules/payment-number/payment-number-utils"
import { refundSummariesQuery } from "@payky/core/modules/refund/refund-queries"
import { summarizeRefundsByPayment } from "@payky/core/modules/refund/refund-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { router, useLocalSearchParams } from "expo-router"
import { Suspense, useDeferredValue } from "react"
import { ScrollView } from "react-native"
import { Text, XStack } from "tamagui"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../hooks/use-infinite-evolu-query.ts"
import { paymentHistoryQueries } from "../../hooks/use-preload-activity.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { RefundBadge } from "../shared/refund-badge.tsx"
import { useDocumentsOverview } from "../shared/use-documents-overview.ts"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  type ActivityColumn,
  type ActivityGroup,
  ActivityList,
  type ActivityRowData,
  LinkPills,
  type LinkPillTone,
} from "./activity-parts.tsx"
import { PaymentStatusIcon } from "./payment-status-display.tsx"
import { usePreloadPaymentDetail } from "./use-preload-payment-detail.ts"

/**
 * The Activity tab's payments list, under `ActivityLayout`'s header and tabs.
 * Its rows wait behind the list's skeleton, so the tab opens on the header
 * and tabs at once rather than on an empty screen.
 */
export function PaymentHistoryPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <PaymentHistory />
    </Suspense>
  )
}

const paymentFilterLabelKeys = {
  all: "paymentHistory.filter.all",
  missingDocument: "activity.filter.missingDocument",
  missingMoney: "activity.filter.missingMoney",
  refunded: "activity.filter.refunded",
} as const satisfies Record<string, TranslationKey>

/** The payments list's filters (navigation/0020). */
const paymentFilters = [
  "all",
  "missingDocument",
  "missingMoney",
  "refunded",
] as const
type PaymentFilter = (typeof paymentFilters)[number]

/** A status as its colored dot and label in the table's Status column. */
const statusColors = {
  paid: "success",
  pending: "warning",
  canceled: "muted-foreground",
  expired: "muted-foreground",
} as const satisfies Record<PaymentStatus, ThemeColor>

/** The minute `now` falls in, so the awaited-money query is cached a minute. */
const minuteOf = (now: Date) =>
  TimestampMs(Math.floor(now.getTime() / 60_000) * 60_000)

function PaymentHistory() {
  const { t } = useTranslation()
  const locale = useLocale()
  const preloadPaymentDetail = usePreloadPaymentDetail()
  usePreloadEvoluQueries(paymentHistoryQueries())
  const { marks: documentMarks } = useDocumentsOverview()
  const refunds = useEvoluQuery(refundSummariesQuery).data
  const refundsByPayment = summarizeRefundsByPayment(refunds)
  // Deferred, so a new minute or a new page keeps the list on screen while
  // its query loads instead of suspending it.
  const awaitingMoney = useEvoluQuery(
    useDeferredValue(paymentIdsAwaitingMoneyQuery(minuteOf(new Date())))
  ).data
  // Each filter seeks its payments by id (tax-document/0027 opens the
  // missing documents with `?filter=undecided`); one with none left lapses.
  const filterIds: Readonly<Record<PaymentFilter, ReadonlyArray<PaymentId>>> = {
    all: [],
    missingDocument: [...documentMarks]
      .filter(([, mark]) => mark === "waits" || mark === "undecided")
      .map(([id]) => id),
    missingMoney: awaitingMoney.map((row) => row.id),
    refunded: [...refundsByPayment.keys()],
  }
  const param = useLocalSearchParams<{ filter?: string }>().filter
  const requested = paymentFilters.find(
    (filter) => filter === (param === "undecided" ? "missingDocument" : param)
  )
  const filter =
    requested === undefined ||
    requested === "all" ||
    filterIds[requested].length === 0
      ? "all"
      : requested
  const among = filter === "all" ? null : filterIds[filter]
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [among?.join() ?? null],
    (limit) =>
      among === null
        ? latestPaymentsQuery(limit)
        : latestPaymentsAmongQuery(among, limit)
  )
  const links = new Map(
    useEvoluQuery(
      useDeferredValue(paymentLinksQuery(rows.map((row) => row.id)))
    ).data.map((row) => [row.id, row] as const)
  )
  // Nothing writes a row when a payment expires, so the clock has to tick on
  // its own or a listed pending payment never becomes Expired.
  const now = useNow(rows.map((row) => row.expiresAt))

  const columns: ReadonlyArray<ActivityColumn> = [
    { key: "number", label: t("activity.columns.number"), flex: 1.5 },
    { key: "time", label: t("activity.columns.time"), flex: 0.7 },
    { key: "bill", label: t("activity.columns.bill"), flex: 1.7 },
    { key: "method", label: t("activity.columns.method"), flex: 1.1 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.1,
      align: "end",
    },
    { key: "status", label: t("activity.columns.status"), flex: 1.3 },
    { key: "links", label: t("activity.columns.links"), flex: 2.8 },
  ]

  /** The row's links: its document, its money, a refund, its closing. */
  const pillsOf = (
    item: PaymentHistoryRow,
    status: PaymentStatus,
    isVoid: boolean
  ): ReadonlyArray<{
    readonly id: string
    readonly label: string
    readonly tone: LinkPillTone
  }> => {
    if (isVoid) return []
    const link = links.get(item.id)
    const mark = documentMarks.get(item.id)
    const sale = link?.documents.find(
      (document) =>
        document.refundId === null && document.originalDocumentId === null
    )
    const document =
      sale !== undefined
        ? {
            id: "document",
            label: t(
              sale.kind === "fullTaxDocument"
                ? "activity.links.taxDocument"
                : "activity.links.document"
            ),
            tone: "done" as const,
          }
        : mark === "waits" || mark === "undecided"
          ? {
              id: "document",
              label: t("activity.links.missingDocument"),
              tone: "missing" as const,
            }
          : status === "pending"
            ? {
                id: "document",
                label: t("activity.links.document"),
                tone: "pending" as const,
              }
            : null
    const money =
      status === "paid"
        ? {
            id: "money",
            label: t("activity.links.money"),
            tone: "done" as const,
          }
        : status === "pending"
          ? {
              id: "money",
              label: t("activity.links.missingMoney"),
              tone: "missing" as const,
            }
          : null
    const refund = refundsByPayment.has(item.id)
      ? {
          id: "refund",
          label: t("activity.links.refund"),
          tone: "neutral" as const,
        }
      : null
    const closings = (link?.closings ?? []).map((closing) => ({
      id: closing.id,
      label: formatClosingNumber(closing),
      tone: "neutral" as const,
    }))
    return [document, money, refund, ...closings].filter(
      (pill) => pill !== null
    )
  }

  const toRow = (item: PaymentHistoryRow): ActivityRowData => {
    const state = derivePaymentHistoryRowState(item, now)
    const documentMark = documentMarks.get(item.id)
    const pills = pillsOf(item, state.status, state.isVoid)
    const statusLabel = t(paymentStatusLabelKey[state.status])
    const amount = formatMoney(
      { value: item.amount, currency: item.currency },
      locale
    )
    const details = [
      formatTime(new Date(item.createdAt), locale),
      item.tableName,
      item.tipAmount > 0
        ? t("paymentHistory.tip", {
            amount: formatMoney(
              { value: item.tipAmount, currency: item.currency },
              locale
            ),
          })
        : null,
    ].filter((part): part is string => part !== null)

    return {
      id: item.id,
      title: resolvePaymentTitle(item, t),
      details,
      methodKinds: item.ownClaimedTransactions.map(
        (transaction) => transaction.transactionKind
      ),
      issues: [
        ...paymentHistoryIssueLabels(state.issueFlags, t),
        ...(documentMark === undefined
          ? []
          : [t(documentMarkLabelKeys[documentMark])]),
      ],
      extra: (
        <>
          <RefundBadge summary={refundsByPayment.get(item.id)} />
          {pills.length === 0 ? null : <LinkPills pills={pills} />}
        </>
      ),
      statusIcon: (
        <PaymentStatusIcon
          status={state.status}
          hasCancellationCollision={state.hasCancellationCollision}
        />
      ),
      amount,
      isVoid: state.isVoid,
      statusLabel,
      cells: {
        number:
          item.paymentSerialNumber === null
            ? "—"
            : formatPaymentNumber({
                date: item.paymentNumberDate,
                codeIndex: item.paymentCodeIndex,
                serialNumber: item.paymentSerialNumber,
              }),
        time: formatTime(new Date(item.createdAt), locale),
        bill:
          item.billLabel ??
          (item.billDisplayNumber === null
            ? null
            : t("bill.list.label", { number: item.billDisplayNumber })) ??
          item.tableName ??
          t("activity.links.noBill"),
        method:
          [
            ...new Set(
              item.ownClaimedTransactions.map((transaction) =>
                t(paymentMethodLabelKey[transaction.transactionKind])
              )
            ),
          ].join(", ") || "—",
        amount: (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
            fontVariant={["tabular-nums"]}
            color={state.isVoid ? "muted-foreground" : "color"}
            textDecorationLine={state.isVoid ? "line-through" : "none"}
          >
            {amount}
          </Text>
        ),
        status: (
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color={
              state.issueFlags.hasCancellationCollision
                ? "warning"
                : statusColors[state.status]
            }
          >
            {`${state.isVoid ? "○" : "●"} ${statusLabel}`}
          </Text>
        ),
        links: <LinkPills pills={pills} />,
      },
      href: {
        pathname: "/activity/[paymentId]",
        params: { paymentId: item.id },
      },
      onOpen: () => preloadPaymentDetail(item.id, item.billId),
    }
  }

  const dayGroups = groupByDay(rows, (item) => new Date(item.createdAt))
  const groups: ReadonlyArray<ActivityGroup> = dayGroups.map(
    (group, groupIndex) => ({
      key: group.date.toDateString(),
      // Only paid payments count: a pending, expired or canceled one is money
      // that never arrived. The last group may continue on the next page.
      title: formatActivityDayTitle({
        date: group.date,
        now,
        locale,
        format: (money) => formatMoney(money, locale),
        amounts: group.items
          .filter(
            (item) => derivePaymentHistoryRowState(item, now).status === "paid"
          )
          .map((item) => ({ value: item.amount, currency: item.currency })),
        isComplete: !hasMore || groupIndex < dayGroups.length - 1,
      }),
      rows: group.items.map(toRow),
    })
  )

  return (
    <ActivityList
      groups={groups}
      columns={columns}
      header={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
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
              {paymentFilters
                .filter(
                  (value) =>
                    value === "all" ||
                    value === filter ||
                    filterIds[value].length > 0
                )
                .map((value) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    attention={
                      value === "missingDocument" || value === "missingMoney"
                    }
                    px={12}
                  >
                    {t(paymentFilterLabelKeys[value], {
                      count: filterIds[value].length,
                    })}
                  </ToggleGroupItem>
                ))}
            </ToggleGroup>
          </XStack>
        </ScrollView>
      }
      emptyListTitle={t("paymentHistory.title")}
      emptyTitle={t("paymentHistory.empty.title")}
      emptyDescription={t("paymentHistory.empty.description")}
      hasMore={hasMore}
      isPending={isPending}
      loadMore={loadMore}
    />
  )
}
