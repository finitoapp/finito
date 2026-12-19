import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { CloseNowError } from "@payky/core/modules/closing/closing-actions"
import type { NotCzechBusinessError } from "@payky/core/modules/accounting-export/accounting-export-actions"
import { startDayCutoff } from "@payky/core/modules/closing/closing-number-utils"
import type {
  ClosingMethod,
  HeldBackReason,
  MovementKind,
} from "@payky/core/modules/closing/closing-types"
import type { ClosingPlan } from "@payky/core/modules/closing/closing-utils"
import { csvDay } from "@payky/core/modules/shared/csv-utils"
import {
  type DateString,
  DateStringSchema,
  type FiatCurrency,
  type TimestampMs,
} from "@payky/core/modules/shared/schema"
import {
  addDays,
  endOfMonth,
  format,
  min,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns"
import type { Href } from "expo-router"

/** Why a movement no closing holds is still out (closing/0004, closing/0008). */
export type UnclosedReason = HeldBackReason | "nextPress"

export interface UnclosedMovement {
  readonly movementKey: string
  readonly kind: MovementKind
  readonly paymentId: string
  readonly reason: UnclosedReason
  readonly movedAt: number
  readonly method: ClosingMethod
  readonly currency: FiatCurrency
  readonly amount: number
}

/**
 * The movements no closing holds yet, each with why: first those held back
 * until their document is issued, which wait for staff, then those the next
 * press takes (after the last closing, by this device's clock or
 * another's), each group newest first. A correction is no movement of its
 * own, so it is left out (closing/0008).
 */
export const unclosedMovements = (
  plan: Pick<ClosingPlan, "entries" | "heldBack" | "afterCutoff">
): ReadonlyArray<UnclosedMovement> =>
  [
    ...plan.heldBack,
    ...[...plan.entries, ...plan.afterCutoff]
      .filter((entry) => entry.kind !== "correction")
      .map(
        (entry): UnclosedMovement => ({
          movementKey: entry.movementKey,
          kind: entry.kind,
          paymentId: entry.paymentId,
          reason: "nextPress",
          movedAt: entry.content.movedAt,
          method: entry.content.method,
          currency: entry.content.currency,
          amount: entry.content.amount,
        })
      ),
  ].sort(
    (first, second) =>
      Number(first.reason === "nextPress") -
        Number(second.reason === "nextPress") || second.movedAt - first.movedAt
  )

/** The sum per currency, in the order the currencies first appear. */
export const sumByCurrency = (
  rows: ReadonlyArray<{
    readonly currency: FiatCurrency
    readonly amount: number
  }>
): ReadonlyArray<{
  readonly currency: FiatCurrency
  readonly amount: number
}> =>
  [...Map.groupBy(rows, (row) => row.currency)].map(([currency, group]) => ({
    currency,
    amount: group.reduce((total, row) => total + row.amount, 0),
  }))

export const unclosedReasonLabelKey = {
  nextPress: "closing.reason.nextPress",
  documentWaits: "closing.reason.documentWaits",
  documentUndecided: "closing.reason.documentUndecided",
  twoDocuments: "closing.reason.twoDocuments",
  correctionWaits: "closing.reason.correctionWaits",
  underpaid: "closing.reason.underpaid",
  canceledWithMoney: "closing.reason.canceledWithMoney",
} as const satisfies Record<UnclosedReason, TranslationKey>

export const movementKindLabelKey = {
  sale: "closing.kind.sale",
  refund: "closing.kind.refund",
  extraMoney: "closing.kind.extraMoney",
  correction: "closing.kind.correction",
} as const satisfies Record<MovementKind, TranslationKey>

export const closingMethodLabelKey = {
  ...paymentMethodLabelKey,
  outside: "paymentDetail.refunds.method.outside",
} as const satisfies Record<ClosingMethod, TranslationKey>

export const closeNowErrorKey = {
  InvalidStartDay: "closing.press.error.invalidStartDay",
  LastClosingNotSynced: "closing.press.error.lastClosingNotSynced",
  ClosingDeviceIsAnother: "closing.press.error.closingDeviceIsAnother",
  ClosingIdTaken: "closing.press.error.closingIdTaken",
} as const satisfies Record<CloseNowError["type"], TranslationKey>

export const accountantExportErrorKey = {
  NotCzechBusiness: "closing.export.error.notCzechBusiness",
} as const satisfies Record<NotCzechBusinessError["type"], TranslationKey>

/** The export's period: whole Prague days, both inclusive (closing/0013). */
export interface ExportDays {
  readonly from: DateString
  readonly to: DateString
}

const toDateString = (day: Date): DateString =>
  DateStringSchema.parse(format(day, "yyyy-MM-dd"))

/**
 * The export's preset periods by the Prague day of `now` (closing/0008):
 * the last calendar month whole, the default, this month up to today, or
 * today alone, where a day's export starts (closing/0016).
 */
export const exportPresetDays = (
  preset: "lastMonth" | "thisMonth" | "today",
  now: Date
): ExportDays => {
  const today = parseISO(csvDay(now))
  if (preset === "today") {
    return { from: toDateString(today), to: toDateString(today) }
  }
  if (preset === "thisMonth") {
    return { from: toDateString(startOfMonth(today)), to: toDateString(today) }
  }
  const lastMonth = subMonths(today, 1)
  return {
    from: toDateString(startOfMonth(lastMonth)),
    to: toDateString(endOfMonth(lastMonth)),
  }
}

/**
 * The export's period for the month Documents shows (navigation/0020): the
 * whole month, or up to today, by the Prague day of `now`, while it runs.
 */
export const monthExportDays = (month: Date, now: Date): ExportDays => {
  const today = parseISO(csvDay(now))
  const last = endOfMonth(month)
  return {
    from: toDateString(startOfMonth(month)),
    to: toDateString(min([last, today])),
  }
}

const pragueMidnight = (day: string): TimestampMs => {
  const at = startDayCutoff(day)
  if (at === null) throw new Error(`Not a day: ${day}`)
  return at
}

/** `[from, to)` of `loadAccountantExport` for the days, reversed days swapped. */
export const exportRange = ({
  from,
  to,
}: ExportDays): { readonly from: TimestampMs; readonly to: TimestampMs } => {
  const [first, last] = from <= to ? [from, to] : [to, from]
  return {
    from: pragueMidnight(first),
    to: pragueMidnight(format(addDays(parseISO(last), 1), "yyyy-MM-dd")),
  }
}

/** A closing's detail, an opening's too, which shows the effective one. */
export const closingHref = (closingId: string): Href => ({
  pathname: "/accounting/closings/[closingId]",
  params: { closingId },
})

export const paymentHref = (paymentId: string): Href => ({
  pathname: "/activity/[paymentId]",
  params: { paymentId },
})
