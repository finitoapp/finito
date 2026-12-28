import {
  type StatsSearch,
  StatsSearchSchema,
  statsPeriodFromSearch,
} from "@payky/app-shared/stats-search"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import type { StatsPeriod } from "@payky/core/modules/sales-stats/sales-stats-types"
import { statsPeriodRanges } from "@payky/core/modules/sales-stats/sales-stats-utils"
import { businessDayOf } from "@payky/core/modules/shared/business-day"
import { router, useLocalSearchParams } from "expo-router"
import ChartColumn from "lucide-react-native/icons/chart-column"
import { Suspense } from "react"
import { Text, XStack, YStack } from "tamagui"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { PulseDot } from "../../components/pulse-dot.tsx"
import { Screen } from "../../components/screen.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Skeleton } from "../../components/ui/skeleton.tsx"
import { useWideWindow } from "../../components/web-column.tsx"
import { useDayEndHour } from "../../hooks/use-day-end-hour.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { edge } from "../../theme/tokens.ts"
import { formatStatsRange, PeriodSelector } from "../shared/period-selector.tsx"
import { DeviceBreakdown } from "./device-breakdown.tsx"
import { KpiTiles } from "./kpi-tiles.tsx"
import { ExpectedCashSummary, MethodBreakdown } from "./method-breakdown.tsx"
import { OpenBillsSummary } from "./open-bills-summary.tsx"
import { RevenueChart } from "./revenue-chart.tsx"
import { SalesHeatmap } from "./sales-heatmap.tsx"
import { Signals } from "./signals.tsx"
import { TopSales } from "./top-sales.tsx"
import {
  useSalesStats,
  useStatsLoadedAt,
  useStatsNow,
} from "./use-sales-stats.ts"
import { VatRecap } from "./vat-recap.tsx"

/**
 * The sales statistics screen (access/0008), Activity's third tab under
 * `ActivityLayout`'s header and tabs: the period selector, then one
 * section per block, top to bottom. The period lives in the route's params so
 * back and a restart keep it; every param falls back instead of throwing.
 */
export function StatsPage() {
  const params = useLocalSearchParams<{
    period?: string
    from?: string
    to?: string
  }>()
  const search = StatsSearchSchema.parse(params)
  const now = useStatsNow()
  const period = statsPeriodFromSearch(
    search,
    businessDayOf(now, useDayEndHour())
  )
  const wide = useWideWindow()
  const selector = (
    <PeriodSelector
      period={period}
      onChange={(next: StatsSearch) => {
        router.setParams({
          period: next.period,
          from: next.from,
          to: next.to,
        })
      }}
    />
  )

  return (
    <Screen>
      {wide ? (
        // A desk's toolbar: the period beside what it covers.
        <XStack gap="4" items="flex-start">
          <YStack w={560}>{selector}</YStack>
          <YStack flex={1} minW={0} pt="1.5">
            <PeriodSummary period={period} now={now} />
          </YStack>
        </XStack>
      ) : (
        <>
          {selector}
          <PeriodSummary period={period} now={now} />
        </>
      )}
      <Suspense fallback={<StatsSkeleton />}>
        <PeriodStats period={period} now={now} />
      </Suspense>
    </Screen>
  )
}

/**
 * The exact range on screen and the one it compares with, then whether the
 * figures are live (*Today*) or when they loaded.
 */
function PeriodSummary({
  period,
  now,
}: {
  readonly period: StatsPeriod
  readonly now: Date
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const dayEndHour = useDayEndHour()
  const { range, comparison } = statsPeriodRanges(period, now, dayEndHour)
  const live = period.kind === "today"
  const loadedAt = useStatsLoadedAt(range)

  return (
    <XStack items="flex-start" justify="space-between" gap="3" px="1">
      <YStack flex={1} minW={0}>
        <Text fontSize="xs" lineHeight="xs" fontWeight="600">
          {formatStatsRange(range, locale, dayEndHour)}
        </Text>
        <Text fontSize="xs" lineHeight="xs" color="muted-foreground">
          {t("stats.comparison", {
            range: formatStatsRange(comparison, locale, dayEndHour),
          })}
        </Text>
      </YStack>
      {live ? (
        <XStack items="center" gap="1.5">
          <PulseDot color="success" loop="ping" />
          <Text fontSize="xs" lineHeight="xs" color="success">
            {t("stats.live")}
          </Text>
        </XStack>
      ) : loadedAt === undefined ? null : (
        <Text fontSize="xs" lineHeight="xs" color="muted-foreground" shrink={0}>
          {t("stats.loadedAt", {
            time: new Date(loadedAt).toLocaleTimeString(locale, {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })}
        </Text>
      )}
    </XStack>
  )
}

function PeriodStats({
  period,
  now,
}: {
  readonly period: StatsPeriod
  readonly now: Date
}) {
  const [settings] = useEvoluQuery(settingsQuery).data
  const { t } = useTranslation()
  const stats = useSalesStats(period, now)
  const wide = useWideWindow()

  // Not tied to the period, so it shows on an empty one too.
  const openBills = (
    <OpenBillsSummary accountCurrency={getFiatCurrency(settings)} />
  )

  if (stats === null) return <StatsSkeleton />
  if (stats.kpis.length === 0) {
    return (
      <>
        <YStack items="center" gap="2" py="12">
          <Icon icon={ChartColumn} size={40} color="muted-foreground" />
          <Text fontWeight="600">{t("stats.empty.title")}</Text>
          <Text color="muted-foreground" text="center">
            {t("stats.empty.description")}
          </Text>
        </YStack>
        {openBills}
      </>
    )
  }

  const [primary] = stats.kpis
  const kpis = (
    <KpiTiles kpis={stats.kpis} comparisonKpis={stats.comparisonKpis} />
  )
  const cash = <ExpectedCashSummary cash={stats.cash} />
  const chart =
    primary === undefined ? null : (
      <RevenueChart
        hourRows={stats.hourRows}
        comparisonHourRows={stats.comparisonWholeHourRows}
        ranges={stats.ranges}
        currency={primary.currency}
        now={now}
      />
    )
  const methods = <MethodBreakdown methods={stats.methods} kpis={stats.kpis} />
  const topSales = <TopSales stats={stats} />
  const devices = <DeviceBreakdown stats={stats} />
  const heatmap =
    primary === undefined ? null : (
      <SalesHeatmap stats={stats} currency={primary.currency} />
    )
  const signals = <Signals stats={stats} />
  const vat = <VatRecap stats={stats} />

  if (wide) {
    // A desk (navigation/0020): the figures in one row, then the time and
    // the goods on the left and the money's breakdowns in a column beside.
    return (
      <>
        {kpis}
        <XStack gap="4" items="flex-start">
          <YStack flex={2} minW={0} gap="4">
            {chart}
            {heatmap}
            {topSales}
          </YStack>
          <YStack flex={1} minW={0} gap="4">
            {openBills}
            {cash}
            {methods}
            {devices}
            {signals}
            {vat}
          </YStack>
        </XStack>
      </>
    )
  }

  return (
    <>
      {kpis}
      {openBills}
      {cash}
      {chart}
      {methods}
      {topSales}
      {devices}
      {heatmap}
      {signals}
      {vat}
    </>
  )
}

function StatsSkeleton() {
  return (
    <>
      <XStack flexWrap="wrap" gap="2">
        {Array.from({ length: 5 }, (_, index) => (
          <YStack
            // biome-ignore lint/suspicious/noArrayIndexKey: static loading tiles
            key={index}
            w={index === 0 ? "100%" : "47%"}
            grow={index === 0 ? 0 : 1}
            gap="2"
            p="3"
            rounded="md"
            bg="card"
            {...edge("block")}
          >
            <Skeleton w={64} h={12} />
            <Skeleton w={index === 0 ? 128 : 80} h={index === 0 ? 28 : 20} />
            <Skeleton w={32} h={12} />
          </YStack>
        ))}
      </XStack>
      <ListSkeleton rows={1} />
      <YStack gap="4" p="4" rounded="md" bg="card" {...edge("block")}>
        <Skeleton w={96} h={12} />
        <Skeleton w="100%" h={160} />
      </YStack>
    </>
  )
}
