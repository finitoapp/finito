import Download from "lucide-react-native/icons/download"
import { type ReactNode, Suspense, useState } from "react"
import { View, YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { FixedHeader } from "../../components/fixed-header.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import {
  screenPaddingX,
  useFixedHeaderInset,
} from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { usePathnameSelect } from "../../core/current-pathname.ts"
import { useRequirePermission } from "../../core/use-access.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import type {
  AccountingTab,
  ActivityTab,
} from "../shared/activity-tab-order.ts"
import { AccountingTabs, ActivityTabs } from "../shared/activity-tabs.tsx"
import { SalesExportDialog } from "./export-dialog.tsx"

/**
 * The tab a path belongs to: the screen itself, or the root a detail beside
 * it opened from (the master pane, navigation/0002).
 */
const activityTabOf = (pathname: string): ActivityTab =>
  pathname.startsWith("/activity/stats") ? "stats" : "sales"

const accountingTabOf = (pathname: string): AccountingTab =>
  pathname.startsWith("/accounting/transactions") ? "transactions" : "documents"

/**
 * The lists' placeholder, below the header as the list will be. Each list
 * page puts it around its own rows too: under a route, Expo Router wraps the
 * page in a Suspense boundary of its own, inside this layout's, and that
 * one's fallback is empty.
 */
export function ActivityFallback() {
  const headerInset = useFixedHeaderInset()
  return (
    <YStack pt={headerInset ?? 0} px={screenPaddingX}>
      <ListSkeleton rows={5} />
    </YStack>
  )
}

/**
 * Web `apps/web-app/src/features/activity/activity-layout.tsx`: the header
 * and tabs over Activity's root screens, the sales and the statistics,
 * mounted once by `app/(menu)/activity/(tabs)` so switching tabs swaps only
 * the screen under them.
 */
export function ActivityLayout({ children }: { readonly children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <SectionLayout
      title={t("activity.title")}
      endAddon={<SalesExport />}
      tabOf={activityTabOf}
      tabs={(props) => <ActivityTabs {...props} />}
    >
      {children}
    </SectionLayout>
  )
}

/**
 * Finito only: the header and tabs over Accounting's root screens, the
 * documents and the account transactions, mounted once by
 * `app/(menu)/accounting/(tabs)` as Activity's.
 */
export function AccountingLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <SectionLayout
      title={t("accounting.title")}
      tabOf={accountingTabOf}
      tabs={(props) => <AccountingTabs {...props} />}
    >
      {children}
    </SectionLayout>
  )
}

interface TabsProps<Tab extends string> {
  readonly active: Tab
  readonly onSelect: (tab: Tab) => void
}

/**
 * A menu tab's header and line tabs over its root screens: the tabs keep one
 * height on every one and their underline slides to the new tab. The
 * header's start stays empty, as on every root screen of the menu section,
 * whose Home entry leads out. Header and tabs stand still above the screen
 * under them (`FixedHeader`, design/0011), where web's scroll away.
 *
 * A pressed tab answers at once: its underline slides and the placeholder
 * replaces the screen in the same frame, while the route takes a few more
 * (Expo Router queues the replace, then the root layout re-renders) and the
 * new screen then loads behind the same placeholder. The screens stay
 * mounted, only hidden, meanwhile: they hold the tabs' navigator, and
 * without it mounted Expo Router would replace the whole tab in the menu's
 * tabs navigator, building the entire screen again. Any route change, Back
 * included, brings the selection in line with the route again.
 */
function SectionLayout<Tab extends string>({
  title,
  endAddon,
  tabOf,
  tabs,
  children,
}: {
  readonly title: string
  /** The header's trailing control, opposite where a back arrow stands. */
  readonly endAddon?: ReactNode
  readonly tabOf: (pathname: string) => Tab
  readonly tabs: (props: TabsProps<Tab>) => ReactNode
  readonly children: ReactNode
}) {
  // Only the tab is read from the route: opening a detail over the list
  // leaves the header and tabs alone.
  const routed = usePathnameSelect(tabOf)
  const [selected, setSelected] = useState(routed)
  const [lastRouted, setLastRouted] = useState(routed)
  if (routed !== lastRouted) {
    setLastRouted(routed)
    setSelected(routed)
  }
  const switching = selected !== routed

  return (
    <FixedHeader
      resetKey={selected}
      footer={<MenuBarSpacer />}
      header={
        <>
          <FadeHeader title={title} startAddon={null} endAddon={endAddon} />
          {tabs({ active: selected, onSelect: setSelected })}
        </>
      }
    >
      {switching ? <ActivityFallback /> : null}
      <View flex={1} display={switching ? "none" : "flex"}>
        <Suspense fallback={<ActivityFallback />}>{children}</Suspense>
      </View>
    </FixedHeader>
  )
}

/**
 * The export of sales (closing/0015), behind `stats`, at the end of
 * Activity's header (navigation/0024): it opens on the last month.
 */
function SalesExport() {
  const { t } = useTranslation()
  const { require } = useRequirePermission()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        iconStart={Download}
        aria-label={t("activity.salesExport.title")}
        onPress={async () => {
          if (await require("stats", "access.action.exportSales")) setOpen(true)
        }}
      />
      <SalesExportDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
