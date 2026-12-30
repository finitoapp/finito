import { sqliteFalse } from "@evolu/common"
import { formatEetDateTime } from "@payky/core/modules/eet/eet-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  eetReportEntries,
  isLastEetRequestUnlogged,
  lastEetAttempt,
  resolveEetReportFilter,
  waitingEetEntries,
} from "./eet-reports.ts"

const now = new Date("2026-12-19T14:00:00Z")
const hoursAgo = (hours: number) =>
  formatEetDateTime(new Date(now.getTime() - hours * 3_600_000))

const row = (
  id: string,
  saleAt: ReturnType<typeof formatEetDateTime>,
  overrides: Partial<{
    unsupportedReason: "beforeProductionStart" | null
    lastAttemptResult: "retry" | "rejected" | null
    pok: string | null
    isTest: 0 | 1 | null
  }> = {}
) => ({
  id,
  saleAt,
  environment: "production" as const,
  unsupportedReason: null,
  lastAttemptResult: null,
  pok: null,
  isTest: null,
  ...overrides,
})

describe("the screen of sales for EET (eet/0033)", () => {
  test("lists every state newest first, a confirmed one by its confirmation whatever its last refusal", () => {
    const entries = eetReportEntries(
      [
        row("confirmed", hoursAgo(50), {
          lastAttemptResult: "rejected",
          pok: "pok",
          isTest: sqliteFalse,
        }),
        row("never", hoursAgo(1), {
          unsupportedReason: "beforeProductionStart",
        }),
        row("waiting", hoursAgo(3)),
      ],
      now
    )

    expect(
      entries.map(({ row: { id }, status, isOverdue }) => [
        id,
        status,
        isOverdue,
      ])
    ).toEqual([
      ["never", "beforeProductionStart", false],
      ["waiting", "pending", false],
      ["confirmed", "confirmed", false],
    ])
  })

  test("filters what still waits, the overdue and the rejected ones, leaving out what EET never takes", () => {
    const waiting = waitingEetEntries(
      [
        row("retried", hoursAgo(1), { lastAttemptResult: "retry" }),
        row("rejected", hoursAgo(2), { lastAttemptResult: "rejected" }),
        row("overdue", hoursAgo(49)),
        row("never", hoursAgo(60), {
          unsupportedReason: "beforeProductionStart",
        }),
      ],
      now
    )
    const ids = (entries: typeof waiting.waiting) =>
      entries.map((entry) => entry.row.id)

    expect(ids(waiting.waiting)).toEqual(["retried", "rejected", "overdue"])
    expect(ids(waiting.overdue)).toEqual(["overdue"])
    expect(ids(waiting.rejected)).toEqual(["rejected"])
  })

  test("opens on the filter the address asks for, on everything otherwise", () => {
    expect(resolveEetReportFilter("waiting")).toBe("waiting")
    expect(resolveEetReportFilter(undefined)).toBe("all")
    expect(resolveEetReportFilter("nonsense")).toBe("all")
  })

  test("says when the last request is not in the log", () => {
    const sent = {
      attemptStartedAt: TimestampMs(100),
      lastAttemptAt: TimestampMs(100),
      pok: null,
    }
    const confirmed = { ...sent, pok: "pok" }

    // Nothing sent yet, and this device's own requests.
    expect(
      isLastEetRequestUnlogged(
        { attemptStartedAt: null, lastAttemptAt: null, pok: null },
        undefined,
        now
      )
    ).toBe(false)
    expect(
      isLastEetRequestUnlogged(sent, { startedAt: 100, outcome: "retry" }, now)
    ).toBe(false)
    expect(
      isLastEetRequestUnlogged(
        confirmed,
        { startedAt: 101, outcome: "accepted" },
        now
      )
    ).toBe(false)
    // The log has none, an older one, or one EET never confirmed.
    expect(isLastEetRequestUnlogged(sent, undefined, now)).toBe(true)
    expect(
      isLastEetRequestUnlogged(sent, { startedAt: 99, outcome: "retry" }, now)
    ).toBe(true)
    expect(
      isLastEetRequestUnlogged(
        confirmed,
        { startedAt: 101, outcome: "retry" },
        now
      )
    ).toBe(true)
    // One that never ended: about to be logged at first, missing after.
    const unfinished = { ...sent, attemptStartedAt: TimestampMs(200) }
    const older = { startedAt: 100, outcome: "retry" } as const
    expect(isLastEetRequestUnlogged(unfinished, older, new Date(1_000))).toBe(
      false
    )
    expect(isLastEetRequestUnlogged(unfinished, older, now)).toBe(true)
  })

  test("names the last attempt, one that never ended among them", () => {
    const attempt = {
      attemptStartedAt: TimestampMs(100),
      lastAttemptAt: TimestampMs(100),
      lastAttemptResult: "rejected" as const,
      pok: null,
    }
    expect(
      lastEetAttempt({
        attemptStartedAt: null,
        lastAttemptAt: null,
        lastAttemptResult: null,
        pok: null,
      })
    ).toBeNull()
    expect(lastEetAttempt(attempt)).toEqual({ state: "rejected", at: 100 })
    expect(lastEetAttempt({ ...attempt, pok: "pok" })).toEqual({
      state: "confirmed",
      at: 100,
    })
    expect(
      lastEetAttempt({ ...attempt, attemptStartedAt: TimestampMs(200) })
    ).toEqual({ state: "unanswered", at: 200 })
    expect(lastEetAttempt({ ...attempt, lastAttemptAt: null })).toEqual({
      state: "unanswered",
      at: 100,
    })
  })
})
