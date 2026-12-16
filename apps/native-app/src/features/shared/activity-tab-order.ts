/** Activity's tabs, each its own route under `/activity` (navigation/0020). */
export type ActivityTab =
  | "payments"
  | "bills"
  | "documents"
  | "transactions"
  | "closings"
  | "stats"

/**
 * The order the tabs are drawn in: Payments first, the screen Activity
 * opens on and the record that links the others, then Documents
 * (navigation/0020).
 */
export const activityTabOrder: ReadonlyArray<ActivityTab> = [
  "payments",
  "documents",
  "bills",
  "transactions",
  "closings",
  "stats",
]
