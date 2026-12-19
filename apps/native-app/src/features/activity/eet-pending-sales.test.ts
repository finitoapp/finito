import { formatEetDateTime } from "@payky/core/modules/eet/eet-utils"
import { describe, expect, test } from "vitest"
import {
  countEetPending,
  eetPendingEntries,
  filterEetPending,
} from "./eet-pending-sales.ts"

const now = new Date("2026-12-19T14:00:00Z")
const hoursAgo = (hours: number) =>
  formatEetDateTime(new Date(now.getTime() - hours * 3_600_000))

const row = (
  id: string,
  saleAt: ReturnType<typeof formatEetDateTime>,
  overrides: Partial<{
    unsupportedReason: "beforeProductionStart" | null
    lastAttemptResult: "retry" | "rejected" | null
  }> = {}
) => ({
  id,
  saleAt,
  environment: "production" as const,
  unsupportedReason: null,
  lastAttemptResult: null,
  ...overrides,
})

describe("the screen of sales waiting for EET (eet/0028)", () => {
  test("lists only what still waits, newest first, sales and reversals together", () => {
    const entries = eetPendingEntries({
      sales: [
        row("old", hoursAgo(5)),
        row("never", hoursAgo(1), {
          unsupportedReason: "beforeProductionStart",
        }),
        row("new", hoursAgo(1)),
      ],
      reversals: [row("reversal", hoursAgo(3))],
      now,
    })

    expect(entries.map((entry) => [entry.kind, entry.row.id])).toEqual([
      ["sale", "new"],
      ["reversal", "reversal"],
      ["sale", "old"],
    ])
  })

  test("filters the overdue and the rejected ones and counts each filter", () => {
    const entries = eetPendingEntries({
      sales: [
        row("waiting", hoursAgo(1), { lastAttemptResult: "retry" }),
        row("rejected", hoursAgo(2), { lastAttemptResult: "rejected" }),
        row("overdue", hoursAgo(49)),
      ],
      reversals: [],
      now,
    })

    expect(
      filterEetPending(entries, "overdue").map((entry) => entry.row.id)
    ).toEqual(["overdue"])
    expect(
      filterEetPending(entries, "rejected").map((entry) => entry.row.id)
    ).toEqual(["rejected"])
    expect(countEetPending(entries)).toEqual({
      all: 3,
      overdue: 1,
      rejected: 1,
    })
  })
})
