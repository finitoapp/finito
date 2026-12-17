import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { BillHistoryItemSummary } from "@payky/core/modules/bill/bill-utils"
import type { ActivityPillTone } from "./activity-parts.tsx"

/**
 * What a bill's row in Activity says beside its amount (navigation/0021):
 * only what is not as it should be. A closed bill its payments cover says
 * nothing.
 */
export type BillAttention =
  /** Still open: its normal state, but staff want to see it. */
  | "open"
  /** Discarded, yet its payments cover it (docs/bill-payment-states.md). */
  | "cancellationCollision"
  | "overpaid"
  | "underpaid"
  /** Discarded and nothing came in: how it ended, not a task. */
  | "canceled"

export const billAttentionLabelKeys = {
  open: "billHistory.attention.open",
  cancellationCollision: "bill.collision.title",
  overpaid: "billHistory.overpaid",
  underpaid: "billHistory.underpaid",
  canceled: "bill.status.canceled",
} as const satisfies Record<BillAttention, TranslationKey>

export const billAttentionTones = {
  open: "neutral",
  cancellationCollision: "attention",
  overpaid: "attention",
  underpaid: "attention",
  canceled: "muted",
} as const satisfies Record<BillAttention, ActivityPillTone>

/**
 * A bill's attention items, in the order its row shows them. Underpaid is
 * said, as `billHistoryIssueLabels` says it, only once a payment landed or
 * staff closed the bill without one: every open cart with nothing paid yet
 * is underpaid by definition, and its "Open" already says so.
 */
export const billAttention = (
  summary: BillHistoryItemSummary
): ReadonlyArray<BillAttention> => {
  if (summary.status === "canceled" && !summary.hasCancellationCollision)
    return ["canceled"]
  const items: ReadonlyArray<BillAttention | null> = [
    summary.status === "open" ? "open" : null,
    summary.hasCancellationCollision ? "cancellationCollision" : null,
    summary.coverage === "overpaid" ? "overpaid" : null,
    summary.coverage === "underpaid" &&
    (summary.claimedSum > 0 || summary.closedWithoutPayment)
      ? "underpaid"
      : null,
  ]
  return items.filter((item) => item !== null)
}
