import { transactionAccountsQuery } from "@payky/core/modules/account-transaction/account-transaction-queries"
import { type ReactNode, Suspense, useState } from "react"
import { View, YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import {
  screenPaddingX,
  useScrollAwayHeaderInset,
} from "../../components/screen.tsx"
import { ScrollAwayHeader } from "../../components/scroll-away-header.tsx"
import { usePathnameSelect } from "../../core/current-pathname.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import type { ActivityTab } from "../shared/activity-tab-order.ts"
import { ActivityTabs } from "../shared/activity-tabs.tsx"

/**
 * The tab a path under `/activity` belongs to: the screen itself, or the
 * root a detail beside it opened from (the master pane, navigation/0002).
 */
const activityTabOf = (pathname: string): ActivityTab =>
  (
    [
      ["/activity/bills", "bills"],
      ["/activity/documents", "documents"],
      ["/activity/transactions", "transactions"],
      ["/activity/stats", "stats"],
      ["/activity/closings", "closings"],
    ] as const
  ).find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "payments"

/**
 * The lists' placeholder, below the header as the list will be. Each list
 * page puts it around its own rows too: under a route, Expo Router wraps the
 * page in a Suspense boundary of its own, inside this layout's, and that
 * one's fallback is empty.
 */
export function ActivityFallback() {
  const headerInset = useScrollAwayHeaderInset()
  return (
    <YStack pt={headerInset ?? 0} px={screenPaddingX}>
      <ListSkeleton rows={5} />
    </YStack>
  )
}

/**
 * Web `apps/web-app/src/features/activity/activity-layout.tsx`: the header
 * and tabs over Activity's root screens, payments, bills, statistics and
 * Finito's documents, transactions (navigation/0020) and closings
 * (navigation/0001, closing/0008), mounted once by `app/(menu)/activity/(tabs)` so
 * switching tabs swaps only the screen under them: the tabs keep one
 * height on every one and their pill slides to the new tab. The header's
 * start stays empty, as on every root screen of the menu section, whose
 * Home entry leads out. As on web, header and tabs scroll away with the
 * screen under them (`ScrollAwayHeader`).
 *
 * A pressed tab answers at once: its pill slides and the placeholder
 * replaces the screen in the same frame, while the route takes a few more
 * (Expo Router queues the replace, then the root layout re-renders) and the
 * new screen then loads behind the same placeholder. The screens stay
 * mounted, only hidden, meanwhile: they hold the tabs' navigator, and
 * without it mounted Expo Router would replace the whole Activity tab in
 * the menu's tabs navigator, building the entire screen again. Any route change,
 * Back included, brings the selection in line with the route again.
 */
export function ActivityLayout({ children }: { readonly children: ReactNode }) {
  const { t } = useTranslation()
  // Only the tab is read from the route: opening a payment over the list
  // leaves the header and tabs alone.
  const routed = usePathnameSelect(activityTabOf)
  const [selected, setSelected] = useState(routed)
  const [lastRouted, setLastRouted] = useState(routed)
  if (routed !== lastRouted) {
    setLastRouted(routed)
    setSelected(routed)
  }
  const switching = selected !== routed

  return (
    <ScrollAwayHeader
      resetKey={selected}
      footer={<MenuBarSpacer />}
      header={
        <>
          <FadeHeader title={t("activity.title")} startAddon={null} />
          <Suspense
            fallback={<ActivityTabs active={selected} onSelect={setSelected} />}
          >
            <ActivityTabsWithCounts active={selected} onSelect={setSelected} />
          </Suspense>
        </>
      }
    >
      {switching ? <ActivityFallback /> : null}
      <View flex={1} display={switching ? "none" : "flex"}>
        <Suspense fallback={<ActivityFallback />}>{children}</Suspense>
      </View>
    </ScrollAwayHeader>
  )
}

/**
 * The tabs with the incoming money no payment claims yet counted on
 * Transactions (navigation/0020).
 */
function ActivityTabsWithCounts({
  active,
  onSelect,
}: {
  readonly active: ActivityTab
  readonly onSelect: (tab: ActivityTab) => void
}) {
  const accounts = useEvoluQuery(transactionAccountsQuery).data
  return (
    <ActivityTabs
      active={active}
      onSelect={onSelect}
      counts={{
        transactions: accounts.reduce(
          (sum, account) => sum + account.unpairedCount,
          0
        ),
      }}
    />
  )
}
