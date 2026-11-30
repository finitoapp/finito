import { err, ok, type Result } from "@evolu/common"
import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type ClosingTime,
  type OpeningIntervals,
  OpeningIntervalsSchema,
  type OpeningWeek,
  type OpeningWeekday,
  OpeningWeekSchema,
  openingWeekdays,
} from "@payky/core/modules/opening-hours/opening-hours-types"
import {
  type DateString,
  DateStringSchema,
  type TimeOfDay,
  TimeOfDaySchema,
} from "@payky/core/modules/shared/schema"
import { format, parseISO } from "date-fns"

/** An interval as the editor holds it: a time not picked yet is `null`. */
export interface DraftInterval {
  readonly opens: TimeOfDay | null
  readonly closes: ClosingTime | null
}
export type DraftDay = ReadonlyArray<DraftInterval>
export type DraftWeek = Readonly<Record<OpeningWeekday, DraftDay>>

export type DayError = "missingTime" | "closesBeforeOpens" | "overlap"

export const dayErrorKeys = {
  missingTime: "settings.openingHours.interval.missingTime",
  closesBeforeOpens: "settings.openingHours.interval.closesBeforeOpens",
  overlap: "settings.openingHours.interval.overlap",
} as const satisfies Record<DayError, TranslationKey>

/**
 * `00:00` picked as a closing time: nothing runs past midnight
 * (opening-hours/0002), so it can only mean the day's end, stored as `24:00`.
 */
export const midnight = TimeOfDaySchema.parse("00:00")

/** A day's first interval starts as the usual 9 to 5; later ones start empty. */
export const newInterval = (day: DraftDay): DraftInterval =>
  day.length === 0
    ? {
        opens: TimeOfDaySchema.parse("09:00"),
        closes: TimeOfDaySchema.parse("17:00"),
      }
    : { opens: null, closes: null }

// The schema refuses an unsorted day rather than sorting it.
const byOpens = (day: DraftDay): DraftDay =>
  day.toSorted((a, b) => (a.opens ?? "").localeCompare(b.opens ?? ""))

/** A day's intervals in order, or what is wrong with them. */
export const parseDraftDay = (
  day: DraftDay
): Result<OpeningIntervals, DayError> => {
  if (
    day.some((interval) => interval.opens === null || interval.closes === null)
  )
    return err("missingTime")
  const parsed = OpeningIntervalsSchema.safeParse(byOpens(day))
  if (parsed.success) return ok(parsed.data)
  return err(
    parsed.error.issues.some((issue) => issue.path.at(-1) === "closes")
      ? "closesBeforeOpens"
      : "overlap"
  )
}

/** The week to save, or `null` while a day is wrong (`parseDraftDay` says how). */
export const parseDraftWeek = (week: DraftWeek): OpeningWeek | null => {
  const parsed = OpeningWeekSchema.safeParse(
    Object.fromEntries(openingWeekdays.map((day) => [day, byOpens(week[day])]))
  )
  return parsed.success ? parsed.data : null
}

/** `09:00–12:00, 13:00–17:00`; `24:00` stays as it is stored. */
export const formatIntervals = (intervals: OpeningIntervals): string =>
  intervals.map(({ opens, closes }) => `${opens}–${closes}`).join(", ")

/** One date, or both ends of a range (Hermes has no `formatRange`). */
export const formatDateRange = (
  from: DateString,
  to: DateString,
  locale: string
): string =>
  from === to
    ? formatDate(parseISO(from), locale)
    : `${formatDate(parseISO(from), locale)} – ${formatDate(parseISO(to), locale)}`

/** Today on the device's calendar. */
export const today = (): DateString =>
  DateStringSchema.parse(format(new Date(), "yyyy-MM-dd"))

/** Both ends picked, the first no later than the last; else `null`. */
export const parseRange = (
  from: DateString | null,
  to: DateString | null
): { readonly from: DateString; readonly to: DateString } | null =>
  from === null || to === null || to < from ? null : { from, to }
