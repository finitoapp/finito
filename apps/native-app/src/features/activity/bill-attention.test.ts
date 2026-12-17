import type { BillHistoryItemSummary } from "@payky/core/modules/bill/bill-utils"
import { Integer, NonNegativeInteger } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { billAttention, billAttentionTones } from "./bill-attention.ts"

const summary = (
  overrides: Partial<BillHistoryItemSummary> = {}
): BillHistoryItemSummary => ({
  status: "closed",
  hasCancellationCollision: false,
  closedWithoutPayment: false,
  billTotal: Integer(250),
  claimedSum: NonNegativeInteger(250),
  coverage: "paid",
  ...overrides,
})

describe("a bill's row says only what needs attention (navigation/0021)", () => {
  test("says nothing of a closed bill its payments cover", () => {
    expect(billAttention(summary())).toEqual([])
  })

  test("shows an open bill without asking to act, until a payment leaves it short", () => {
    const open = billAttention(
      summary({
        status: "open",
        claimedSum: NonNegativeInteger(0),
        coverage: "underpaid",
      })
    )
    expect(open).toEqual(["open"])
    expect(billAttentionTones.open).toBe("neutral")
    expect(
      billAttention(
        summary({
          status: "open",
          claimedSum: NonNegativeInteger(100),
          coverage: "underpaid",
        })
      )
    ).toEqual(["open", "underpaid"])
  })

  test("asks about a collision and overpayment, and only names a plain cancellation", () => {
    const collision = billAttention(
      summary({
        status: "canceled",
        hasCancellationCollision: true,
        claimedSum: NonNegativeInteger(300),
        coverage: "overpaid",
      })
    )
    expect(collision).toEqual(["cancellationCollision", "overpaid"])
    expect(collision.map((item) => billAttentionTones[item])).toEqual([
      "attention",
      "attention",
    ])
    const canceled = billAttention(
      summary({
        status: "canceled",
        claimedSum: NonNegativeInteger(0),
        coverage: "underpaid",
      })
    )
    expect(canceled).toEqual(["canceled"])
    expect(billAttentionTones.canceled).toBe("muted")
  })
})
