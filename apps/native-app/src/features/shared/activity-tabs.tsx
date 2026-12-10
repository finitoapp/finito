import { router } from "expo-router"
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs.tsx"
import {
  usePreloadActivity,
  usePreloadBillHistory,
} from "../../hooks/use-preload-activity.ts"
import { useTranslation } from "../../hooks/use-translation.ts"

export type ActivityTab = "payments" | "bills" | "stats" | "closings"

const activityTabHrefs = {
  payments: "/activity",
  bills: "/activity/bills",
  stats: "/activity/stats",
  closings: "/activity/closings",
} as const satisfies Record<ActivityTab, string>

/**
 * Web `apps/web-app/src/features/shared/activity-tabs.tsx`: Activity's
 * payments, bills and statistics (navigation/0001), and Finito's closings
 * (closing/0008), each its own route;
 * switching replaces rather than pushes, so Back and the menu's Home leave
 * Activity instead of rewinding through tabs. The statistics need `stats`,
 * so the access gate asks for the PIN there (access/0012). `onSelect`
 * hears the tab as it is pressed, before the route follows, so the screen
 * can answer the press at once.
 */
export function ActivityTabs({
  active,
  onSelect,
}: {
  readonly active: ActivityTab
  readonly onSelect: (tab: ActivityTab) => void
}) {
  const { t } = useTranslation()
  const preloadPayments = usePreloadActivity()
  const preloadBills = usePreloadBillHistory()
  // A list tab starts loading its first page as it is pressed.
  const preloads = {
    payments: preloadPayments,
    bills: preloadBills,
    stats: undefined,
    closings: undefined,
  } satisfies Record<ActivityTab, (() => void) | undefined>
  const go = (tab: ActivityTab) => {
    if (tab === active) return
    preloads[tab]?.()
    onSelect(tab)
    router.replace(activityTabHrefs[tab])
  }

  return (
    <Tabs value={active}>
      <TabsList>
        <TabsTrigger value="payments" onPress={() => go("payments")}>
          {t("activity.tabs.payments")}
        </TabsTrigger>
        <TabsTrigger value="bills" onPress={() => go("bills")}>
          {t("activity.tabs.bills")}
        </TabsTrigger>
        <TabsTrigger value="stats" onPress={() => go("stats")}>
          {t("activity.tabs.stats")}
        </TabsTrigger>
        <TabsTrigger value="closings" onPress={() => go("closings")}>
          {t("activity.tabs.closings")}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
