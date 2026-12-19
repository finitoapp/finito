import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { NotCzechBusinessError } from "@payky/core/modules/accounting-export/accounting-export-actions"
import { pragueDayStart } from "@payky/core/modules/accounting-export/accounting-export-utils"
import { csvDay } from "@payky/core/modules/shared/csv-utils"
import {
  type DateString,
  DateStringSchema,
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

export const accountantExportErrorKey = {
  NotCzechBusiness: "accountingExport.error.notCzechBusiness",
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
  const at = pragueDayStart(day)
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

export const paymentHref = (paymentId: string): Href => ({
  pathname: "/activity/[paymentId]",
  params: { paymentId },
})
