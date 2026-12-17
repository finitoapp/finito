import { Slot } from "expo-router"
import { AccountingLayout } from "../../../../src/features/activity/activity-layout.tsx"

/**
 * Accounting's three root screens, documents, transactions and closings,
 * under one header and one set of tabs, a single tab of the menu's tabs
 * navigator (`app/(menu)/_layout.tsx`), as Activity's.
 */
export default function AccountingTabsLayout() {
  return (
    <AccountingLayout>
      <Slot />
    </AccountingLayout>
  )
}
