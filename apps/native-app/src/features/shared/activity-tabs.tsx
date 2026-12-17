import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { router } from "expo-router"
import { ScrollView } from "react-native"
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs.tsx"
import { usePreloadActivity } from "../../hooks/use-preload-activity.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  type AccountingTab,
  type ActivityTab,
  accountingTabOrder,
  activityTabOrder,
} from "./activity-tab-order.ts"

const activityTabHrefs = {
  sales: "/activity",
  stats: "/activity/stats",
} as const satisfies Record<ActivityTab, string>

const activityTabLabelKeys = {
  sales: "activity.tabs.sales",
  stats: "activity.tabs.stats",
} as const satisfies Record<ActivityTab, TranslationKey>

const accountingTabHrefs = {
  documents: "/accounting",
  transactions: "/accounting/transactions",
  closings: "/accounting/closings",
} as const satisfies Record<AccountingTab, string>

const accountingTabLabelKeys = {
  documents: "accounting.tabs.documents",
  transactions: "accounting.tabs.transactions",
  closings: "accounting.tabs.closings",
} as const satisfies Record<AccountingTab, TranslationKey>

interface SectionTabsProps<Tab extends string> {
  readonly active: Tab
  readonly onSelect: (tab: Tab) => void
}

/**
 * Web `apps/web-app/src/features/shared/activity-tabs.tsx`: Activity's sales
 * and statistics, each its own route; switching replaces rather than
 * pushes, so Back and the menu's Home leave Activity instead of rewinding
 * through tabs. The statistics need `stats`, so the access gate asks for the
 * PIN there (access/0012). `onSelect` hears the tab as it is pressed, before
 * the route follows, so the screen can answer the press at once.
 */
export function ActivityTabs(props: SectionTabsProps<ActivityTab>) {
  const preloadSales = usePreloadActivity()
  // The sales start loading their first page as their tab is pressed.
  const preloads = {
    sales: preloadSales,
    stats: undefined,
  } satisfies Record<ActivityTab, (() => void) | undefined>
  return (
    <SectionTabs
      {...props}
      order={activityTabOrder}
      hrefs={activityTabHrefs}
      labelKeys={activityTabLabelKeys}
      preloads={preloads}
    />
  )
}

/** Accounting's documents, transactions and closings, drawn as Activity's tabs. */
export function AccountingTabs(props: SectionTabsProps<AccountingTab>) {
  return (
    <SectionTabs
      {...props}
      order={accountingTabOrder}
      hrefs={accountingTabHrefs}
      labelKeys={accountingTabLabelKeys}
    />
  )
}

function SectionTabs<Tab extends string>({
  active,
  onSelect,
  order,
  hrefs,
  labelKeys,
  preloads,
}: SectionTabsProps<Tab> & {
  readonly order: ReadonlyArray<Tab>
  readonly hrefs: Readonly<Record<Tab, string>>
  readonly labelKeys: Readonly<Record<Tab, TranslationKey>>
  readonly preloads?: Readonly<Record<Tab, (() => void) | undefined>>
}) {
  const { t } = useTranslation()
  const labelOf = (tab: Tab): string => {
    const key: TranslationKey = labelKeys[tab]
    return t(key)
  }
  const go = (tab: Tab) => {
    if (tab === active) return
    preloads?.[tab]?.()
    onSelect(tab)
    router.replace(hrefs[tab])
  }

  return (
    <Tabs value={active}>
      {/* Line tabs, each as wide as its label; the row scrolls sideways
          should they outgrow a phone. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <TabsList flex={1} variant="line">
          {order.map((tab) => (
            <TabsTrigger key={tab} value={tab} onPress={() => go(tab)}>
              {labelOf(tab)}
            </TabsTrigger>
          ))}
        </TabsList>
      </ScrollView>
    </Tabs>
  )
}
