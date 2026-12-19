import { isWaitingForEet } from "@payky/core/modules/eet/eet-overview-utils"
import type {
  EetAttemptResult,
  EetDateTime,
  EetEnvironment,
  EetSaleStatus,
  EetUnsupportedReason,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetSaleStatus,
  isEetSaleOverdue,
} from "@payky/core/modules/eet/eet-utils"
import { parseISO } from "date-fns"

/** What an unconfirmed sale or reversal row carries that its state needs. */
interface PendingFields {
  readonly saleAt: EetDateTime
  readonly environment: EetEnvironment
  readonly unsupportedReason: EetUnsupportedReason | null
  readonly lastAttemptResult: EetAttemptResult | null
}

/** One row of the screen of sales waiting for EET (eet/0028). */
export interface EetPendingEntry<Sale, Reversal> {
  readonly kind: "sale" | "reversal"
  readonly row: Sale | Reversal
  readonly status: EetSaleStatus
  readonly isOverdue: boolean
}

export const eetPendingFilters = ["all", "overdue", "rejected"] as const

export type EetPendingFilter = (typeof eetPendingFilters)[number]

/**
 * The sales and reversals still waiting for EET (`isWaitingForEet`), newest
 * first, each with its state: one EET never takes is left out, as the EET
 * page's count leaves it out.
 */
export const eetPendingEntries = <
  Sale extends PendingFields,
  Reversal extends PendingFields,
>({
  sales,
  reversals,
  now,
}: {
  readonly sales: ReadonlyArray<Sale>
  readonly reversals: ReadonlyArray<Reversal>
  readonly now: Date
}): ReadonlyArray<EetPendingEntry<Sale, Reversal>> =>
  [
    ...sales.map((row) => ({ kind: "sale" as const, row })),
    ...reversals.map((row) => ({ kind: "reversal" as const, row })),
  ]
    .filter(({ row }) => isWaitingForEet(row))
    .map(({ kind, row }) => {
      const status = deriveEetSaleStatus({
        confirmation: null,
        environment: row.environment,
        unsupportedReason: row.unsupportedReason,
        lastAttemptResult: row.lastAttemptResult,
      })
      return {
        kind,
        row,
        status,
        isOverdue: isEetSaleOverdue({ status, saleAt: row.saleAt, now }),
      }
    })
    .sort(
      (a, b) =>
        parseISO(b.row.saleAt).getTime() - parseISO(a.row.saleAt).getTime()
    )

const matchesFilter = {
  all: () => true,
  overdue: (entry) => entry.isOverdue,
  rejected: (entry) => entry.status === "rejected",
} satisfies Record<
  EetPendingFilter,
  (
    entry: Pick<EetPendingEntry<unknown, unknown>, "status" | "isOverdue">
  ) => boolean
>

/** The entries a filter chip shows. */
export const filterEetPending = <
  Entry extends EetPendingEntry<unknown, unknown>,
>(
  entries: ReadonlyArray<Entry>,
  filter: EetPendingFilter
): ReadonlyArray<Entry> => entries.filter(matchesFilter[filter])

/** How many entries each filter chip shows, for its label. */
export const countEetPending = (
  entries: ReadonlyArray<EetPendingEntry<unknown, unknown>>
): Readonly<Record<EetPendingFilter, number>> => ({
  all: entries.length,
  overdue: filterEetPending(entries, "overdue").length,
  rejected: filterEetPending(entries, "rejected").length,
})
