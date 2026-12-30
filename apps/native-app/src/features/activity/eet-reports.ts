import { type SqliteBoolean, sqliteTrue } from "@evolu/common"
import { isWaitingForEet } from "@payky/core/modules/eet/eet-overview-utils"
import type {
  EetAttemptOutcome,
  EetAttemptResult,
  EetDateTime,
  EetEnvironment,
  EetSaleStatus,
  EetUnsupportedReason,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetSaleStatus,
  hasLostEetAnswer,
  isEetSaleOverdue,
} from "@payky/core/modules/eet/eet-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { parseISO } from "date-fns"

/** What a sale's or a reversal's row carries that its state needs. */
interface EetReportFields {
  readonly saleAt: EetDateTime
  readonly environment: EetEnvironment
  readonly unsupportedReason: EetUnsupportedReason | null
  readonly lastAttemptResult: EetAttemptResult | null
  /** The confirmation's, `null` until EET confirms. */
  readonly pok: string | null
  readonly isTest: SqliteBoolean | null
}

/** One row of the screen of sales for EET (eet/0033). */
export interface EetReportEntry<Row> {
  readonly row: Row
  readonly status: EetSaleStatus
  readonly isOverdue: boolean
}

export const eetReportFilters = [
  "all",
  "waiting",
  "overdue",
  "rejected",
] as const

export type EetReportFilter = (typeof eetReportFilters)[number]

/** The filter `?filter=` asks for; an unknown one, or none, is all. */
export const resolveEetReportFilter = (
  param: string | undefined
): EetReportFilter =>
  eetReportFilters.find((filter) => filter === param) ?? "all"

/** Sales and reversals, newest first, each with its state. */
export const eetReportEntries = <Row extends EetReportFields>(
  rows: ReadonlyArray<Row>,
  now: Date
): ReadonlyArray<EetReportEntry<Row>> =>
  rows
    .map((row) => {
      const status = deriveEetSaleStatus({
        confirmation:
          row.pok === null ? null : { isTest: row.isTest === sqliteTrue },
        environment: row.environment,
        unsupportedReason: row.unsupportedReason,
        lastAttemptResult: row.lastAttemptResult,
      })
      return {
        row,
        status,
        isOverdue: isEetSaleOverdue({ status, saleAt: row.saleAt, now }),
      }
    })
    .sort(
      (a, b) =>
        parseISO(b.row.saleAt).getTime() - parseISO(a.row.saleAt).getTime()
    )

/**
 * The entries each filter but All shows, out of the unconfirmed rows. They
 * hold every waiting sale (`isWaitingForEet`), not the loaded pages' alone:
 * one EET never takes is left out, as the EET page's count leaves it out.
 */
export const waitingEetEntries = <Row extends EetReportFields>(
  unconfirmed: ReadonlyArray<Row>,
  now: Date
): Readonly<
  Record<Exclude<EetReportFilter, "all">, ReadonlyArray<EetReportEntry<Row>>>
> => {
  const waiting = eetReportEntries(unconfirmed.filter(isWaitingForEet), now)
  return {
    waiting,
    overdue: waiting.filter((entry) => entry.isOverdue),
    rejected: waiting.filter((entry) => entry.status === "rejected"),
  }
}

/**
 * The last request for a sale or a reversal, for its row: its time and what
 * came of it, `null` before the first. One whose sending started but whose
 * result was never recorded is under way, or was lost with the device that
 * sent it, which another device can tell only from this.
 */
export const lastEetAttempt = (row: {
  readonly attemptStartedAt: TimestampMs | null
  readonly lastAttemptAt: TimestampMs | null
  readonly lastAttemptResult: EetAttemptResult | null
  readonly pok: string | null
}): {
  readonly state: "confirmed" | "unanswered" | "rejected" | "retry"
  readonly at: TimestampMs
} | null => {
  if (
    row.pok === null &&
    row.attemptStartedAt !== null &&
    hasLostEetAnswer(row)
  )
    return { state: "unanswered", at: row.attemptStartedAt }
  if (row.lastAttemptAt === null) return null
  return {
    // A confirmed row may keep the result of an attempt before it.
    state:
      row.pok !== null
        ? "confirmed"
        : row.lastAttemptResult === "rejected"
          ? "rejected"
          : "retry",
    at: row.lastAttemptAt,
  }
}

/** Longer than this device takes from a request's start to its log row. */
const requestLoggedWithinMs = 10_000

/** When a request that has not ended should be in the log, if it is this device's. */
export const eetRequestLoggedBy = (startedAt: TimestampMs): TimestampMs =>
  TimestampMs(startedAt + requestLoggedWithinMs)

/**
 * Whether the last request for a sale or a reversal is missing from this
 * device's log, which holds the requests it sent itself unless the log syncs
 * (eet/0017): another device sent later, or EET confirmed what this one's
 * last request did not, which also holds between clocks that differ. So is
 * one sent before the log existed. One that only just started may be this
 * device's own, which is about to be logged, so it is not missing yet.
 */
export const isLastEetRequestUnlogged = (
  record: {
    /** Written before a request leaves, so one that never ended counts too. */
    readonly attemptStartedAt: TimestampMs | null
    readonly lastAttemptAt: TimestampMs | null
    readonly pok: string | null
  },
  latest:
    | {
        readonly startedAt: number
        readonly outcome: EetAttemptOutcome | null
      }
    | undefined,
  now: Date
): boolean => {
  if (record.attemptStartedAt === null) return false
  if (
    hasLostEetAnswer(record) &&
    now.getTime() <= eetRequestLoggedBy(record.attemptStartedAt)
  )
    return false
  if (latest === undefined) return true
  return (
    record.attemptStartedAt > latest.startedAt ||
    (record.pok !== null && latest.outcome !== "accepted")
  )
}
