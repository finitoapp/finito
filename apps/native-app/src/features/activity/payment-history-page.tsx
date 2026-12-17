import {
  derivePaymentHistoryRowState,
  formatActivityDayTotal,
  type PaymentHistoryRow,
  paymentHistoryIssueLabelKeys,
  refundBadgeLabel,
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
import {
  awaitingMoneyWindowDays,
  paymentIdsAwaitingMoneyQuery,
} from "@payky/core/modules/payment/payment-links-queries"
import {
  latestPaymentsAmongQuery,
  latestPaymentsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundSummariesQuery } from "@payky/core/modules/refund/refund-queries"
import { summarizeRefundsByPayment } from "@payky/core/modules/refund/refund-utils"
import { Integer, TimestampMs } from "@payky/core/modules/shared/schema"
import { router, useLocalSearchParams } from "expo-router"
import { Suspense, useDeferredValue } from "react"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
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
  asksToAct,
  type PaymentAttention,
  paidByMethod,
  paymentAttention,
} from "./payment-attention.ts"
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
  // Nothing writes a row when a payment expires, so the clock has to tick on
  // its own or a listed pending payment never becomes Expired; it also ticks
  // each minute while money is awaited, so the wait's length keeps up.
  const now = useNow([
    ...rows.map((row) => row.expiresAt),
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
    { key: "bill", label: t("activity.columns.bill"), flex: 2.4 },
    { key: "method", label: t("activity.columns.method"), flex: 1.5 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.3,
      align: "end",
    },
    // No payment number: it only serves pairing, and the detail shows it.
    { key: "attention", label: t("activity.columns.attention"), flex: 2.6 },
  ]

  /** What a payment's row says needs attention, as its pills. */
  const pillOf = (
    item: PaymentHistoryRow,
    attention: PaymentAttention
  ): ActivityPill => {
    switch (attention.type) {
      case "awaitingMoney":
        return {
          id: attention.type,
          label: t("activity.attention.awaitingMoney", {
            elapsed: formatElapsed(attention.elapsedMs, locale),
          }),
          // Past the Missing money filter's window it is no longer a task.
          tone: attention.stale ? "muted" : "attention",
        }
      case "missingDocument":
        return {
          id: attention.type,
          label: t("activity.attention.missingDocument"),
          tone: "attention",
        }
      case "documentMark":
        return {
          id: attention.type,
          label: t(documentMarkLabelKeys[attention.mark]),
          tone: "attention",
        }
      case "issue":
        return {
          id: attention.issue,
          label: t(paymentHistoryIssueLabelKeys[attention.issue]),
          tone: "attention",
        }
      case "refunded":
        return {
          id: attention.type,
          label:
            refundBadgeLabel(refundsByPayment.get(item.id), t, (value) =>
              formatMoney(value, locale)
            ) ?? "",
          tone: "neutral",
        }
      case "ended":
        return {
          id: attention.type,
          label: t(paymentStatusLabelKey[attention.status]),
          tone: "muted",
        }
    }
  }

  const entries = rows.map((item) => {
    const state = derivePaymentHistoryRowState(item, now)
    const attention = paymentAttention({
      state,
      documentMark: documentMarks.get(item.id),
      // A refund of the tip alone leaves the payment's own amount whole,
      // so it has no badge to show.
      refunded:
        refundBadgeLabel(refundsByPayment.get(item.id), t, (value) =>
          formatMoney(value, locale)
        ) !== null,
      createdAt: item.createdAt,
      now,
    })
    return { item, state, attention }
  })

  const toRow = ({
    item,
    state,
    attention,
  }: (typeof entries)[number]): ActivityRowData => {
    const amount = money(item.amount, item.currency)
    const time = formatTime(new Date(item.createdAt), locale)
    const kinds = [
      ...new Set(
        item.ownClaimedTransactions.map(
          (transaction) => transaction.transactionKind
        )
      ),
    ]
    const tip =
      item.tipAmount > 0
        ? t("paymentHistory.tip", {
            amount: money(item.tipAmount, item.currency),
          })
        : null
    const bill =
      item.billLabel ??
      (item.billDisplayNumber === null
        ? t("activity.links.noBill")
        : t("bill.list.label", { number: item.billDisplayNumber }))
    const pills = attention.map((entry) => pillOf(item, entry))

    return {
      id: item.id,
      title: [bill, item.tableName].filter((part) => part !== null).join(" · "),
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
        bill: (
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color={state.isVoid ? "muted-foreground" : "color"}
          >
            <Text
              fontWeight={
                state.isVoid ? fontWeight.normal : fontWeight.semibold
              }
            >
              {bill}
            </Text>
            {item.tableName === null ? null : (
              <Text color="muted-foreground">{` · ${item.tableName}`}</Text>
            )}
          </Text>
        ),
        method:
          kinds.length === 0 ? (
            "—"
          ) : (
            <XStack items="center" gap={8} minW={0}>
              {kinds.map((kind) => (
                <XStack key={kind} items="center" gap={6} shrink={1}>
                  <Icon
                    icon={paymentMethodIcon[kind]}
                    size={16}
                    color="muted-foreground"
                  />
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color={state.isVoid ? "muted-foreground" : "color"}
                  >
                    {t(paymentMethodShortLabelKey[kind])}
                  </Text>
                </XStack>
              ))}
            </XStack>
          ),
        amount: (
          <YStack items="flex-end" gap={2}>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={state.isVoid ? fontWeight.normal : fontWeight.bold}
              fontVariant={["tabular-nums"]}
              color={state.isVoid ? "muted-foreground" : "color"}
              textDecorationLine={state.isVoid ? "line-through" : "none"}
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
        ),
        attention: <ActivityPills pills={pills} />,
      },
      href: {
        pathname: "/activity/[paymentId]",
        params: { paymentId: item.id },
      },
      onOpen: () => preloadPaymentDetail(item.id, item.billId),
    }
  }

  const dayGroups = groupByDay(entries, ({ item }) => new Date(item.createdAt))
  const groups: ReadonlyArray<ActivityGroup> = dayGroups.map(
    (group, groupIndex) => {
      // Only paid payments count: a pending, expired or canceled one is
      // money that never arrived. The last group may continue on the next
      // page, so it says nothing it cannot say whole; nor does a filtered
      // list, which holds only some of the day.
      const paid = group.items.filter(({ state }) => state.status === "paid")
      const isComplete =
        filter === "all" && (!hasMore || groupIndex < dayGroups.length - 1)
      const total =
        formatActivityDayTotal({
          amounts: paid.map(({ item }) => ({
            value: item.amount,
            currency: item.currency,
          })),
          isComplete,
          format: (value) => formatMoney(value, locale),
        }) ?? undefined
      const byMethod = paidByMethod(paid.map(({ item }) => item))
      const toResolve = group.items.filter(({ attention }) =>
        attention.some(asksToAct)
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
              bill: (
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
                          {formatMoney(
                            {
                              value: Integer(row.amount),
                              currency: row.currency,
                            },
                            locale
                          )}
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
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color="muted-foreground"
                  >
                    {t("activity.day.toResolve", { count: toResolve })}
                  </Text>
                ),
            }
          : undefined,
        rows: group.items.map(toRow),
      }
    }
  )

  return (
    <ActivityList
      groups={groups}
      columns={columns}
      header={
        <YStack gap={8}>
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
          {filter === "missingMoney" ? (
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("activity.filter.missingMoneyWindow", {
                days: awaitingMoneyWindowDays,
              })}
            </Text>
          ) : null}
        </YStack>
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
