import {
  formatActivityDayTotal,
  summarizeBillHistoryRow,
  sumSettledTips,
} from "@payky/app-shared/activity-history"
import { paymentMethodShortLabelKey } from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { AccountTransactionKind } from "@payky/core/modules/account-transaction/account-transaction-types"
import { latestBillsQuery } from "@payky/core/modules/bill/bill-queries"
import {
  calculateBillLineSummaries,
  deriveBillSummaryStats,
} from "@payky/core/modules/bill-line/bill-line-utils"
import { NonNegativeInteger } from "@payky/core/modules/shared/schema"
import { Suspense } from "react"
import { Text, XStack, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import { useInfiniteEvoluQuery } from "../../hooks/use-infinite-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  type ActivityColumn,
  type ActivityGroup,
  ActivityList,
  ActivityPills,
  type ActivityRowData,
} from "./activity-parts.tsx"
import {
  billAttention,
  billAttentionLabelKeys,
  billAttentionTones,
} from "./bill-attention.ts"

/**
 * The Activity tab's bills list, under `ActivityLayout`'s header and tabs,
 * its rows behind the list's skeleton as the payments list's are.
 */
export function BillHistoryPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <BillHistory />
    </Suspense>
  )
}

/** The methods that settled a bill, each its icon and short name. */
function SettledBy({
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
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color={isVoid ? "muted-foreground" : "color"}
          >
            {t(paymentMethodShortLabelKey[kind])}
          </Text>
        </XStack>
      ))}
    </XStack>
  )
}

function MutedCount({ children }: { readonly children: string }) {
  return (
    <Text
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {children}
    </Text>
  )
}

function BillHistory() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [],
    latestBillsQuery
  )

  const columns: ReadonlyArray<ActivityColumn> = [
    {
      key: "time",
      label: t("activity.columns.time"),
      flex: 0.8,
      emphasis: "muted",
    },
    { key: "bill", label: t("activity.columns.bill"), flex: 2.4 },
    { key: "paidBy", label: t("activity.columns.paidBy"), flex: 1.5 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.3,
      align: "end",
    },
    { key: "attention", label: t("activity.columns.attention"), flex: 3.2 },
  ]

  const entries = rows.map((bill) => {
    const summary = summarizeBillHistoryRow(bill)
    return { bill, summary, attention: billAttention(summary) }
  })

  const toRow = ({
    bill,
    summary,
    attention,
  }: (typeof entries)[number]): ActivityRowData => {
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
    const kinds = [
      ...new Set(
        bill.claimedTransactions.map(
          (transaction) => transaction.transactionKind
        )
      ),
    ]
    const label =
      bill.label ?? t("bill.list.label", { number: bill.displayNumber })
    const amount = formatMoney(
      { value: summary.billTotal, currency: bill.currency },
      locale
    )
    // A canceled bill whose money arrived anyway is not void — striking its
    // total through would hide exactly that.
    const isVoid =
      summary.status === "canceled" && !summary.hasCancellationCollision
    const pills = attention.map((item) => ({
      id: item,
      label: t(billAttentionLabelKeys[item]),
      tone: billAttentionTones[item],
    }))

    return {
      id: bill.id,
      title: [label, bill.tableName]
        .filter((part) => part !== null)
        .join(" · "),
      time,
      details: [
        kinds.length === 0
          ? t("tables.tile.itemCount", {
              value: deriveBillSummaryStats(
                calculateBillLineSummaries(bill.lines, bill.items)
              ).itemCount,
            })
          : kinds.map((kind) => t(paymentMethodShortLabelKey[kind])).join(", "),
        tip,
      ].filter((part): part is string => part !== null),
      methodKinds: kinds,
      pills,
      amount,
      isVoid,
      cells: {
        time,
        bill: (
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color={isVoid ? "muted-foreground" : "color"}
          >
            <Text fontWeight={isVoid ? fontWeight.normal : fontWeight.semibold}>
              {label}
            </Text>
            {bill.tableName === null ? null : (
              <Text color="muted-foreground">{` · ${bill.tableName}`}</Text>
            )}
          </Text>
        ),
        paidBy:
          kinds.length === 0 ? (
            "—"
          ) : (
            <SettledBy kinds={kinds} isVoid={isVoid} />
          ),
        amount: (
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
        ),
        attention: <ActivityPills pills={pills} />,
      },
      href: {
        pathname: "/activity/bills/[billId]",
        params: { billId: bill.id },
      },
    }
  }

  const dayGroups = groupByDay(entries, ({ bill }) => new Date(bill.createdAt))
  const groups: ReadonlyArray<ActivityGroup> = dayGroups.map(
    (group, groupIndex) => {
      // Only closed bills count: an open one isn't settled yet and a
      // canceled one never will be. The last group may continue on the next
      // page, so it says nothing it cannot say whole.
      const closed = group.items.filter(
        ({ summary }) => summary.status === "closed"
      )
      const isComplete = !hasMore || groupIndex < dayGroups.length - 1
      const total =
        formatActivityDayTotal({
          format: (money) => formatMoney(money, locale),
          amounts: closed.map(({ bill, summary }) => ({
            value: summary.billTotal,
            currency: bill.currency,
          })),
          isComplete,
        }) ?? undefined
      const toResolve = group.items.filter(({ attention }) =>
        attention.some((item) => billAttentionTones[item] === "attention")
      ).length
      return {
        key: group.date.toDateString(),
        date: group.date,
        summary: isComplete
          ? { label: t("activity.day.closed", { count: closed.length }), total }
          : undefined,
        totals: isComplete
          ? {
              bill: t("activity.day.total"),
              paidBy: (
                <MutedCount>
                  {t("activity.day.bills", { count: closed.length })}
                </MutedCount>
              ),
              amount: total ?? "",
              attention:
                toResolve === 0 ? (
                  ""
                ) : (
                  <MutedCount>
                    {t("activity.day.toResolve", { count: toResolve })}
                  </MutedCount>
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
      emptyListTitle={t("billHistory.title")}
      emptyTitle={t("billHistory.empty.title")}
      emptyDescription={t("billHistory.empty.description")}
      hasMore={hasMore}
      isPending={isPending}
      loadMore={loadMore}
    />
  )
}
