import {
  formatActivityDayTotal,
  resolvePaymentTitle,
} from "@payky/app-shared/activity-history"
import { paymentMethodShortLabelKey } from "@payky/app-shared/activity-labels"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  defaultInfinitePageSize,
  firstInfinitePageQuery,
} from "@payky/app-shared/use-infinite-evolu-query"
import { useNow } from "@payky/app-shared/use-now"
import {
  eetReportsPageQuery,
  unconfirmedEetReversalsQuery,
  unconfirmedEetSalesQuery,
} from "@payky/core/modules/eet/eet-queries"
import { getEetSaleOverdueAt } from "@payky/core/modules/eet/eet-utils"
import { paymentsOfSalesQuery } from "@payky/core/modules/payment/payment-queries"
import { Integer } from "@payky/core/modules/shared/schema"
import { isSameDay, parseISO } from "date-fns"
import {
  router,
  useGlobalSearchParams,
  useLocalSearchParams,
} from "expo-router"
import { type ReactNode, Suspense, useDeferredValue, useState } from "react"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { FixedHeader } from "../../components/fixed-header.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useMasterPane } from "../../core/master-pane.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../hooks/use-infinite-evolu-query.ts"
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
  type EetReportFilter,
  eetReportEntries,
  eetReportFilters,
  lastEetAttempt,
  resolveEetReportFilter,
  waitingEetEntries,
} from "./eet-reports.ts"

const filterLabelKeys = {
  all: "settings.eet.reports.filter.all",
  waiting: "settings.eet.reports.filter.waiting",
  overdue: "settings.eet.reports.filter.overdue",
  rejected: "settings.eet.reports.filter.rejected",
} satisfies Record<EetReportFilter, TranslationKey>

const attemptLabelKeys = {
  confirmed: "settings.eet.reports.attempt.confirmed",
  unanswered: "settings.eet.reports.attempt.unanswered",
  rejected: "settings.eet.reports.attempt.rejected",
  retry: "settings.eet.reports.attempt.retry",
} satisfies Record<
  NonNullable<ReturnType<typeof lastEetAttempt>>["state"],
  TranslationKey
>

const emptyTitleKeys = {
  all: "settings.eet.reports.empty",
  waiting: "settings.eet.unconfirmed.empty",
  overdue: "settings.eet.reports.filter.empty",
  rejected: "settings.eet.reports.filter.empty",
} satisfies Record<EetReportFilter, TranslationKey>

/**
 * `/settings/eet/sales`, Finito only: every sale and reversal for EET,
 * loaded page by page (eet/0033), and filtered by `?filter=` to those still
 * waiting, which the EET page counts and opens here. Each day is
 * a card under its tab as in Activity (navigation/0021), a table on a wide
 * window, which this screen takes whole beside the rail (navigation/0014);
 * a row opens what it sent to EET and got back, in a panel beside the table
 * there, which this page then draws as its master pane.
 */
export function EetReportsPage() {
  const { t } = useTranslation()
  // Beside an open sale Back is the sale's own.
  const isPane = useMasterPane() !== null
  return (
    <FixedHeader
      resetKey="reports"
      header={
        <FadeHeader
          title={t("settings.eet.reports.title")}
          startAddon={isPane ? null : undefined}
        />
      }
    >
      <Suspense fallback={<ActivityFallback />}>
        <EetReports />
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

function EetReports() {
  const { t } = useTranslation()
  const locale = useLocale()
  // Beside an open sale the address is the sale's, which carries the filter.
  const ownParams = useLocalSearchParams<{ filter?: string }>()
  const openParams = useGlobalSearchParams<{ filter?: string }>()
  const masterPane = useMasterPane()
  const filter = resolveEetReportFilter(
    (masterPane === null ? ownParams : openParams).filter
  )
  usePreloadEvoluQueries([
    firstInfinitePageQuery(eetReportsPageQuery),
    unconfirmedEetSalesQuery,
    unconfirmedEetReversalsQuery,
  ])
  const page = useInfiniteEvoluQuery([], eetReportsPageQuery)
  const { data: sales } = useEvoluQuery(unconfirmedEetSalesQuery)
  const { data: reversals } = useEvoluQuery(unconfirmedEetReversalsQuery)
  const unconfirmed = [
    ...sales.map((row) => ({ ...row, kind: "sale" as const })),
    ...reversals.map((row) => ({
      ...row,
      kind: "reversal" as const,
      method: null,
    })),
  ]
  // A row turns overdue 48 hours after its sale without any write.
  const now = useNow(unconfirmed.map((row) => getEetSaleOverdueAt(row.saleAt)))
  const waiting = waitingEetEntries(unconfirmed, now)
  // The waiting ones are all read at once, for their counts, but drawn by
  // pages as All is: a thousand of them drawn together blocked a desktop
  // browser for 2.5 s. Another filter starts from its first page.
  const [waitingPages, setWaitingPages] = useState({ filter, count: 1 })
  const waitingPageCount =
    waitingPages.filter === filter ? waitingPages.count : 1
  const waitingLimit = waitingPageCount * defaultInfinitePageSize
  const entries =
    filter === "all"
      ? eetReportEntries(page.rows, now)
      : waiting[filter].slice(0, waitingLimit)
  const hasMore =
    filter === "all" ? page.hasMore : waiting[filter].length > waitingLimit
  // The bill and table each row's payment paid, for its title. Deferred, so
  // the next page keeps the list on screen while its payments load.
  const paymentsQuery = paymentsOfSalesQuery(
    [...new Set(entries.map((entry) => entry.row.paymentId))],
    []
  )
  const shownPaymentsQuery = useDeferredValue(paymentsQuery)
  const { data: payments } = useEvoluQuery(shownPaymentsQuery)
  const isLoadingPayments = shownPaymentsQuery !== paymentsQuery
  const paymentById = new Map(payments.map((payment) => [payment.id, payment]))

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
      label: t("settings.eet.reports.columns.document"),
      flex: 1.4,
      emphasis: "muted",
    },
    {
      key: "lastAttempt",
      label: t("settings.eet.reports.columns.lastAttempt"),
      flex: 2,
    },
    {
      key: "status",
      label: t("settings.eet.reports.columns.status"),
      flex: 2,
    },
  ]

  type Entry = (typeof entries)[number]
  // A reversal sends the refund back to EET as a negative sale (eet/0007).
  const signedAmount = (entry: Entry): number =>
    entry.row.kind === "reversal" ? -entry.row.amount : entry.row.amount

  const toRow = (entry: Entry): ActivityRowData => {
    const { row } = entry
    const payment = paymentById.get(row.paymentId)
    const paymentTitle =
      payment === undefined
        ? // Blank for the moment it loads, never another name first.
          isLoadingPayments
          ? ""
          : t("paymentHistory.payment")
        : resolvePaymentTitle(payment, t)
    const title =
      row.kind === "reversal"
        ? t("settings.eet.reports.reversal", { title: paymentTitle })
        : paymentTitle
    const tableName = payment?.tableName ?? null
    const amount = formatMoney(
      { value: Integer(signedAmount(entry)), currency: row.currency },
      locale
    )
    const time = formatTime(parseISO(row.saleAt), locale)
    const { method } = row
    const methodLabel =
      method === null ? null : t(paymentMethodShortLabelKey[method])
    const isWaiting = entry.status === "pending" || entry.status === "rejected"
    const pills: ReadonlyArray<ActivityPill> = [
      {
        id: "status",
        label: `${t(eetSaleStatusLabelKey[entry.status])}${entry.isOverdue ? ` · ${t("eet.status.overdue")}` : ""}`,
        tone: isWaiting ? "attention" : "muted",
      },
    ]
    const attempt = lastEetAttempt(row)
    const lastAttempt =
      attempt === null
        ? row.unsupportedReason === null
          ? t("settings.eet.reports.attempt.none")
          : "—"
        : t(attemptLabelKeys[attempt.state], {
            // The row stands under its sale's day, which a late one left.
            time: (isSameDay(attempt.at, parseISO(row.saleAt))
              ? formatTime
              : formatDateTime)(new Date(attempt.at), locale),
          })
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
            {attempt?.state === "rejected" && row.lastErrorMessage !== null ? (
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
        pathname: "/settings/eet/sales/[recordId]",
        params: {
          recordId: row.id,
          ...(filter === "all" ? {} : { filter }),
        },
      },
    }
  }

  const groups: ReadonlyArray<ActivityGroup> = groupByDay(entries, (entry) =>
    parseISO(entry.row.saleAt)
  ).map((group, groupIndex, dayGroups) => {
    // The last day may go on on the next page.
    const isComplete = !hasMore || groupIndex < dayGroups.length - 1
    const rows = group.items.map(toRow)
    const total =
      formatActivityDayTotal({
        amounts: group.items.map((entry) => ({
          value: Integer(signedAmount(entry)),
          currency: entry.row.currency,
        })),
        isComplete,
        format: (value) => formatMoney(value, locale),
      }) ?? undefined
    return {
      key: group.date.toDateString(),
      date: group.date,
      summary: isComplete
        ? {
            label: t(
              filter === "all"
                ? "settings.eet.reports.day.all"
                : "settings.eet.reports.day.count",
              { count: rows.length }
            ),
            total,
          }
        : undefined,
      rows,
    }
  })

  const description = t(
    filter === "all"
      ? "settings.eet.reports.allDescription"
      : "settings.eet.reports.description"
  )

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
            {description}
          </Text>
          {page.rows.length === 0 ? null : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <ToggleGroup
                value={filter}
                onValueChange={(next) => {
                  const params = { filter: next === "all" ? undefined : next }
                  // Beside an open sale, back to the list under it, which
                  // may no longer hold that sale.
                  if (masterPane === null) router.setParams(params)
                  else
                    router.dismissTo({
                      pathname: "/settings/eet/sales",
                      params,
                    })
                }}
                variant="outline"
              >
                {eetReportFilters.map((value) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    attention={value !== "all" && waiting[value].length > 0}
                    px={12}
                  >
                    {value === "all"
                      ? t(filterLabelKeys.all)
                      : `${t(filterLabelKeys[value])} · ${waiting[value].length}`}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </ScrollView>
          )}
        </YStack>
      }
      emptyListTitle={t("settings.eet.reports.title")}
      emptyTitle={t(emptyTitleKeys[filter])}
      emptyDescription={description}
      hasMore={hasMore}
      isPending={page.isPending}
      loadMore={
        filter === "all"
          ? page.loadMore
          : () => setWaitingPages({ filter, count: waitingPageCount + 1 })
      }
    />
  )
}
