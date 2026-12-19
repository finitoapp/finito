import {
  formatActivityDayTotal,
  resolvePaymentTitle,
} from "@payky/app-shared/activity-history"
import { paymentMethodShortLabelKey } from "@payky/app-shared/activity-labels"
import { formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import {
  unconfirmedEetReversalsQuery,
  unconfirmedEetSalesQuery,
} from "@payky/core/modules/eet/eet-queries"
import { getEetSaleOverdueAt } from "@payky/core/modules/eet/eet-utils"
import { latestPaymentsAmongQuery } from "@payky/core/modules/payment/payment-queries"
import { Integer } from "@payky/core/modules/shared/schema"
import { parseISO } from "date-fns"
import { type ReactNode, Suspense, useState } from "react"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { FixedHeader } from "../../components/fixed-header.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { eetSaleStatusLabelKey } from "../shared/eet-sale-status.tsx"
import { paymentMethodIcon } from "../shared/payment-method-display.ts"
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
  countEetPending,
  type EetPendingFilter,
  eetPendingEntries,
  eetPendingFilters,
  filterEetPending,
} from "./eet-pending-sales.ts"
import { usePreloadPaymentDetail } from "./use-preload-payment-detail.ts"

const filterLabelKeys = {
  all: "settings.eet.pending.filter.all",
  overdue: "settings.eet.pending.filter.overdue",
  rejected: "settings.eet.pending.filter.rejected",
} satisfies Record<EetPendingFilter, TranslationKey>

/**
 * `/settings/eet/pending`, Finito only: the sales and reversals still waiting
 * for EET (eet/0028), which the EET page counts and opens here. Each day is
 * a card under its tab as in Activity (navigation/0021), a table on a wide
 * window, which this screen takes whole beside the rail (navigation/0014);
 * a row opens its payment, over the table in a dialog there.
 */
export function EetPendingSalesPage() {
  const { t } = useTranslation()
  return (
    <FixedHeader
      resetKey="pending"
      header={<FadeHeader title={t("settings.eet.pending.title")} />}
    >
      <Suspense fallback={<ActivityFallback />}>
        <PendingSales />
      </Suspense>
    </FixedHeader>
  )
}

function CellText({
  children,
  muted = false,
}: {
  readonly children: ReactNode
  readonly muted?: boolean
}) {
  return (
    <Text
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color={muted ? "muted-foreground" : "color"}
    >
      {children}
    </Text>
  )
}

function PendingSales() {
  const { t } = useTranslation()
  const locale = useLocale()
  const preloadPaymentDetail = usePreloadPaymentDetail()
  usePreloadEvoluQueries([
    unconfirmedEetSalesQuery,
    unconfirmedEetReversalsQuery,
  ])
  const { data: sales } = useEvoluQuery(unconfirmedEetSalesQuery)
  const { data: reversals } = useEvoluQuery(unconfirmedEetReversalsQuery)
  // A row turns overdue 48 hours after its sale without any write.
  const now = useNow(
    [...sales, ...reversals].map((row) => getEetSaleOverdueAt(row.saleAt))
  )
  const entries = eetPendingEntries({ sales, reversals, now })
  const paymentIds = [...new Set(entries.map((entry) => entry.row.paymentId))]
  // The bill and table each row's payment paid, for its title.
  const { data: payments } = useEvoluQuery(
    latestPaymentsAmongQuery(paymentIds, paymentIds.length)
  )
  const paymentById = new Map(payments.map((payment) => [payment.id, payment]))
  const [filter, setFilter] = useState<EetPendingFilter>("all")
  const counts = countEetPending(entries)

  const columns: ReadonlyArray<ActivityColumn> = [
    {
      key: "time",
      label: t("activity.columns.time"),
      flex: 0.8,
      emphasis: "muted",
    },
    { key: "sale", label: t("activity.columns.sale"), flex: 2.2 },
    { key: "method", label: t("activity.columns.method"), flex: 1.3 },
    {
      key: "amount",
      label: t("activity.columns.amount"),
      flex: 1.2,
      align: "end",
    },
    {
      key: "document",
      label: t("settings.eet.pending.columns.document"),
      flex: 1.4,
      emphasis: "muted",
    },
    {
      key: "lastAttempt",
      label: t("settings.eet.pending.columns.lastAttempt"),
      flex: 2,
    },
    {
      key: "status",
      label: t("settings.eet.pending.columns.status"),
      flex: 2,
    },
  ]

  type Entry = (typeof entries)[number]
  // A reversal sends the refund back to EET as a negative sale (eet/0007).
  const signedAmount = (entry: Entry): number =>
    entry.kind === "reversal" ? -entry.row.amount : entry.row.amount

  const toRow = (entry: Entry): ActivityRowData => {
    const { row } = entry
    const payment = paymentById.get(row.paymentId)
    const paymentTitle =
      payment === undefined
        ? t("paymentHistory.payment")
        : resolvePaymentTitle(payment, t)
    const title =
      entry.kind === "reversal"
        ? t("settings.eet.pending.reversal", { title: paymentTitle })
        : paymentTitle
    const tableName = payment?.tableName ?? null
    const amount = formatMoney(
      { value: Integer(signedAmount(entry)), currency: row.currency },
      locale
    )
    const time = formatTime(parseISO(row.saleAt), locale)
    const method = "method" in row ? row.method : null
    const methodLabel =
      method === null ? null : t(paymentMethodShortLabelKey[method])
    const pills: ReadonlyArray<ActivityPill> = [
      {
        id: "status",
        label: `${t(eetSaleStatusLabelKey[entry.status])}${entry.isOverdue ? ` · ${t("eet.status.overdue")}` : ""}`,
        tone: "attention",
      },
    ]
    const lastAttempt =
      row.lastAttemptAt === null
        ? t("settings.eet.pending.attempt.none")
        : t(
            row.lastAttemptResult === "rejected"
              ? "settings.eet.pending.attempt.rejected"
              : "settings.eet.pending.attempt.retry",
            { time: formatTime(new Date(row.lastAttemptAt), locale) }
          )
    return {
      id: row.id,
      title,
      time,
      details: [methodLabel, tableName].filter(
        (part): part is string => part !== null
      ),
      methodKinds: method === null ? [] : [method],
      pills,
      amount,
      isVoid: false,
      cells: {
        time,
        sale: (
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
          >
            <Text fontWeight={fontWeight.semibold}>{title}</Text>
            {tableName === null ? null : (
              <Text color="muted-foreground">{` · ${tableName}`}</Text>
            )}
          </Text>
        ),
        method:
          method === null || methodLabel === null ? (
            "—"
          ) : (
            <XStack items="center" gap={6} minW={0}>
              <Icon
                icon={paymentMethodIcon[method]}
                size={16}
                color="muted-foreground"
              />
              <CellText muted>{methodLabel}</CellText>
            </XStack>
          ),
        amount: (
          <CellText>
            <Text fontWeight={fontWeight.bold}>{amount}</Text>
          </CellText>
        ),
        document: String(row.sequenceNumber),
        lastAttempt: (
          <YStack gap={4} minW={0}>
            <CellText>{lastAttempt}</CellText>
            {row.lastAttemptResult === "rejected" &&
            row.lastErrorMessage !== null ? (
              <Text
                numberOfLines={1}
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {row.lastErrorMessage}
              </Text>
            ) : null}
          </YStack>
        ),
        status: <ActivityPills pills={pills} />,
      },
      href: {
        pathname: "/settings/eet/pending/[paymentId]",
        params: { paymentId: row.paymentId },
      },
      onOpen: () =>
        preloadPaymentDetail(row.paymentId, payment?.billId ?? null),
    }
  }

  const shown = filterEetPending(entries, filter)
  const groups: ReadonlyArray<ActivityGroup> = groupByDay(shown, (entry) =>
    parseISO(entry.row.saleAt)
  ).map((group) => {
    const rows = group.items.map(toRow)
    const total =
      formatActivityDayTotal({
        amounts: group.items.map((entry) => ({
          value: Integer(signedAmount(entry)),
          currency: entry.row.currency,
        })),
        isComplete: true,
        format: (value) => formatMoney(value, locale),
      }) ?? undefined
    return {
      key: group.date.toDateString(),
      date: group.date,
      summary: {
        label: t("settings.eet.pending.day.count", { count: rows.length }),
        total,
      },
      rows,
    }
  })

  return (
    <ActivityList
      groups={groups}
      columns={columns}
      header={
        <YStack gap={12}>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.eet.pending.description")}
          </Text>
          {entries.length === 0 ? null : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <ToggleGroup
                value={filter}
                onValueChange={setFilter}
                variant="outline"
              >
                {eetPendingFilters.map((value) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    attention={value !== "all" && counts[value] > 0}
                    px={12}
                  >
                    {`${t(filterLabelKeys[value])} · ${counts[value]}`}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </ScrollView>
          )}
        </YStack>
      }
      emptyListTitle={t("settings.eet.pending.title")}
      emptyTitle={t("settings.eet.unconfirmed.empty")}
      emptyDescription={t("settings.eet.pending.description")}
      hasMore={false}
      isPending={false}
      loadMore={() => {}}
    />
  )
}
