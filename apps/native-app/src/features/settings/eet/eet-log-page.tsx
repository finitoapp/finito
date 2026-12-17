import { resolvePaymentTitle } from "@payky/app-shared/activity-history"
import { formatRelativeDate } from "@payky/app-shared/format-date"
import { groupByDay } from "@payky/app-shared/group-by-day"
import {
  StatsSearchSchema,
  statsPeriodFromSearch,
} from "@payky/app-shared/stats-search"
import { firstInfinitePageQuery } from "@payky/app-shared/use-infinite-evolu-query"
import { useNow } from "@payky/app-shared/use-now"
import { saveEetLogSyncEnabled } from "@payky/core/modules/eet/eet-actions"
import {
  eetAttemptSummaryQuery,
  eetAttemptsByPaymentIdQuery,
  eetAttemptsQuery,
} from "@payky/core/modules/eet/eet-attempt-queries"
import { eetSettingsQuery } from "@payky/core/modules/eet/eet-queries"
import { isEetLogSyncEnabled } from "@payky/core/modules/eet/eet-utils"
import { PaymentId } from "@payky/core/modules/payment/payment-types"
import { statsPeriodRanges } from "@payky/core/modules/sales-stats/sales-stats-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { startOfTomorrow } from "date-fns"
import { router, useLocalSearchParams } from "expo-router"
import Download from "lucide-react-native/icons/download"
import ReceiptText from "lucide-react-native/icons/receipt-text"
import X from "lucide-react-native/icons/x"
import { Suspense, useState } from "react"
import { FlatList } from "react-native"
import { Text, useTheme, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { ListSkeleton } from "../../../components/list-skeleton.tsx"
import { LoadingView } from "../../../components/loading-view.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { screenPaddingX } from "../../../components/screen.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInfiniteEvoluQuery } from "../../../hooks/use-infinite-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  eetAttemptNavItem,
  eetAttemptTitle,
} from "../../shared/eet-attempt-display.tsx"
import {
  formatStatsRange,
  PeriodSelector,
} from "../../shared/period-selector.tsx"
import { EetLogExportDialog } from "./eet-log-export-dialog.tsx"

/**
 * `/settings/eet/log`: every request this device keeps of the EET log
 * (eet/0017), the whole account's while the log syncs, newest first, a day
 * to a card; a row opens the request. A period of the statistics' selector,
 * 7 days unless the route names another, its summary and the CSV export;
 * `?paymentId=` lists that payment's requests instead, with no period and
 * no export. The account's switch that syncs the log between its devices
 * heads it, off until set. Owner-only, as the EET settings it is reached
 * from.
 */
export function EetLogPage() {
  const theme = useTheme()
  const { t } = useTranslation()

  return (
    <SafeAreaView
      style={{
        flex: 1,
        paddingHorizontal: screenPaddingX,
        backgroundColor: theme.background.val,
      }}
    >
      <Suspense
        fallback={
          <>
            <FadeHeader title={t("settings.eet.log.title")} />
            <LoadingView />
          </>
        }
      >
        <EetLog />
      </Suspense>
    </SafeAreaView>
  )
}

function EetLog() {
  const { t } = useTranslation()
  const locale = useLocale()
  const ownerId = useEetLogOwnerId()
  const params = useLocalSearchParams<{
    period?: string
    from?: string
    to?: string
    paymentId?: string
  }>()
  const parsedPaymentId = PaymentId.safeParse(params.paymentId)
  const paymentId = parsedPaymentId.success ? parsedPaymentId.data : null
  const search = StatsSearchSchema.parse(params)
  // Ticks at midnight, so Today and 7 days move on with the day.
  const now = useNow([TimestampMs(startOfTomorrow().getTime())])
  const period = statsPeriodFromSearch(
    { ...search, period: search.period ?? "last7Days" },
    now
  )
  const { range } = statsPeriodRanges(period, now)
  const from = TimestampMs(Date.parse(range.fromIso))
  const to = TimestampMs(Date.parse(range.toIso))
  const createPage = (limit: number) =>
    paymentId === null
      ? eetAttemptsQuery(ownerId, from, to, limit)
      : eetAttemptsByPaymentIdQuery(ownerId, paymentId, limit)
  const summaryQuery =
    paymentId === null ? eetAttemptSummaryQuery(ownerId, from, to) : null
  usePreloadEvoluQueries([
    eetSettingsQuery,
    summaryQuery,
    firstInfinitePageQuery(createPage),
  ])
  const [settings] = useEvoluQuery(eetSettingsQuery).data
  const [summary] = useOptionalEvoluQuery(summaryQuery).data
  const { rows, hasMore, isPending, loadMore } = useInfiniteEvoluQuery(
    [ownerId, paymentId, from, to],
    createPage
  )
  const [exporting, setExporting] = useState(false)
  const [firstRow] = rows
  const paymentTitle =
    firstRow === undefined
      ? t("paymentHistory.payment")
      : resolvePaymentTitle(firstRow, t)
  const groups = groupByDay(rows, (row) => new Date(row.startedAt))
  const rangeText = formatStatsRange(range, locale)

  return (
    <>
      <FadeHeader
        title={t("settings.eet.log.title")}
        endAddon={
          paymentId === null ? (
            <Button
              variant="ghost"
              size="icon"
              iconStart={Download}
              aria-label={t("settings.eet.log.export")}
              onPress={() => setExporting(true)}
            />
          ) : null
        }
      />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 16 }}
        data={groups}
        keyExtractor={(group) => group.date.toDateString()}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (hasMore && !isPending) loadMore()
        }}
        ListHeaderComponent={
          <YStack gap={12}>
            <EetLogSyncSwitch enabled={isEetLogSyncEnabled(settings)} />
            {paymentId === null ? (
              <>
                <PeriodSelector
                  period={period}
                  onChange={(next) => {
                    router.setParams({
                      period: next.period,
                      from: next.from,
                      to: next.to,
                    })
                  }}
                />
                <YStack gap={4} px={4}>
                  <Text
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    fontWeight={fontWeight.semibold}
                  >
                    {rangeText}
                  </Text>
                  {summary === undefined ? null : (
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {t("settings.eet.log.summary", {
                        total: summary.total,
                        confirmed: summary.confirmed,
                        unconfirmed: summary.unconfirmed,
                      })}
                    </Text>
                  )}
                </YStack>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                self="flex-start"
                iconEnd={X}
                label={paymentTitle}
                aria-label={t("settings.eet.log.filter.remove", {
                  name: paymentTitle,
                })}
                onPress={() => router.setParams({ paymentId: undefined })}
              />
            )}
          </YStack>
        }
        ListEmptyComponent={
          <VerticalNav
            items={[]}
            empty={
              <EmptyState
                icon={ReceiptText}
                title={t("settings.eet.log.empty.title")}
                description={t(
                  paymentId === null
                    ? "settings.eet.log.empty.description"
                    : "settings.eet.log.empty.payment"
                )}
              />
            }
          />
        }
        ListFooterComponent={
          hasMore && isPending ? <ListSkeleton rows={5} /> : undefined
        }
        renderItem={({ item: group }) => (
          <VerticalNav
            title={formatRelativeDate(group.date, now, locale)}
            items={group.items.map((row) =>
              eetAttemptNavItem({
                row,
                title: eetAttemptTitle(row, t),
                showAmount: true,
                t,
                locale,
              })
            )}
          />
        )}
      />
      {paymentId === null ? (
        <EetLogExportDialog
          open={exporting}
          onClose={() => setExporting(false)}
          ownerId={ownerId}
          from={from}
          to={to}
          rangeText={rangeText}
          count={summary?.total ?? 0}
        />
      ) : null}
    </>
  )
}

/**
 * Whether the log syncs between the account's devices (eet/0017): while
 * off, each keeps only its own requests, which its description says.
 */
function EetLogSyncSwitch({ enabled }: { readonly enabled: boolean }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const sync = useInlineChoice(enabled, (checked) =>
    runToast(async (run) => {
      await run.ok(saveEetLogSyncEnabled(checked))
    })
  )

  return (
    <SettingsTileList>
      <SwitchRow
        label={t("settings.eet.log.sync.label")}
        description={t(
          sync.value ? "settings.eet.log.sync.on" : "settings.eet.log.sync.off"
        )}
        checked={sync.value}
        disabled={sync.saving}
        onCheckedChange={(checked) => {
          void sync.choose(checked)
        }}
      />
    </SettingsTileList>
  )
}
