/** Activity's tabs, each its own route under `/activity`: the day's view for staff. */
export type ActivityTab = "sales" | "stats"

/** Sales first, the screen Activity opens on, then the statistics. */
export const activityTabOrder: ReadonlyArray<ActivityTab> = ["sales", "stats"]

/** Accounting's tabs, each its own route under `/accounting`: the owner's monthly view. */
export type AccountingTab = "documents" | "transactions" | "closings"

/** Documents first, the screen Accounting opens on. */
export const accountingTabOrder: ReadonlyArray<AccountingTab> = [
  "documents",
  "transactions",
  "closings",
]
