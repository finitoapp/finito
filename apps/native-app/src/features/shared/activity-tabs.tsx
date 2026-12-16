import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { router } from "expo-router"
import { useRef } from "react"
import { ScrollView, type ScrollViewInstance } from "react-native"
import { Text, XStack } from "tamagui"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsTriggerText,
} from "../../components/ui/tabs.tsx"
import {
  usePreloadActivity,
  usePreloadBillHistory,
} from "../../hooks/use-preload-activity.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { type ActivityTab, activityTabOrder } from "./activity-tab-order.ts"

const activityTabHrefs = {
  payments: "/activity",
  bills: "/activity/bills",
  documents: "/activity/documents",
  transactions: "/activity/transactions",
  stats: "/activity/stats",
  closings: "/activity/closings",
} as const satisfies Record<ActivityTab, string>

const activityTabLabelKeys = {
  payments: "activity.tabs.payments",
  bills: "activity.tabs.bills",
  documents: "activity.tabs.documents",
  transactions: "activity.tabs.transactions",
  closings: "activity.tabs.closings",
  stats: "activity.tabs.stats",
} as const satisfies Record<ActivityTab, TranslationKey>

/** The tabs a phone's list scrolls to its end to show. */
const endTabs: ReadonlySet<ActivityTab> = new Set(["closings", "stats"])

/**
 * Web `apps/web-app/src/features/shared/activity-tabs.tsx`: Activity's
 * payments, bills and statistics (navigation/0001), and Finito's documents
 * and transactions (navigation/0020) and closings (closing/0008), each its
 * own route;
 * switching replaces rather than pushes, so Back and the menu's Home leave
 * Activity instead of rewinding through tabs. The statistics need `stats`,
 * so the access gate asks for the PIN there (access/0012). `onSelect`
 * hears the tab as it is pressed, before the route follows, so the screen
 * can answer the press at once.
 */
/** A tab's count of what waits there, in the amber of money to pair. */
function CountBadge({ count }: { readonly count: number }) {
  return (
    <XStack px={7} py={1} rounded={shape.pill} bg="warning-10">
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={fontWeight.semibold}
        color="warning"
      >
        {count}
      </Text>
    </XStack>
  )
}

export function ActivityTabs({
  active,
  onSelect,
  counts = {},
}: {
  readonly active: ActivityTab
  readonly onSelect: (tab: ActivityTab) => void
  /** A count drawn after a tab's label: Transactions' unpaired money. */
  readonly counts?: Partial<Record<ActivityTab, number>>
}) {
  const { t } = useTranslation()
  const scroller = useRef<ScrollViewInstance>(null)
  const preloadPayments = usePreloadActivity()
  const preloadBills = usePreloadBillHistory()
  // A list tab starts loading its first page as it is pressed.
  const preloads = {
    payments: preloadPayments,
    bills: preloadBills,
    documents: undefined,
    transactions: undefined,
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
      {/* Six tabs outgrow a phone (navigation/0020): the list scrolls
          sideways there. They are line tabs, each as wide as its label, the
          count of what waits on one in an amber badge beside it. */}
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        onContentSizeChange={() => {
          if (endTabs.has(active))
            scroller.current?.scrollToEnd({ animated: false })
        }}
      >
        <TabsList flex={1} variant="line">
          {activityTabOrder.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              aria-label={
                (counts[tab] ?? 0) === 0
                  ? undefined
                  : t("activity.tabs.withCount", {
                      label: t(activityTabLabelKeys[tab]),
                      count: counts[tab] ?? 0,
                    })
              }
              onPress={() => go(tab)}
            >
              {(counts[tab] ?? 0) === 0 ? (
                t(activityTabLabelKeys[tab])
              ) : (
                <XStack items="center" gap={6}>
                  <TabsTriggerText
                    line
                    lineActive={tab === active}
                    numberOfLines={1}
                  >
                    {t(activityTabLabelKeys[tab])}
                  </TabsTriggerText>
                  <CountBadge count={counts[tab] ?? 0} />
                </XStack>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </ScrollView>
    </Tabs>
  )
}
