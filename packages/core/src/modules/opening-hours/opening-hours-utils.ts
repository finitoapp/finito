import { differenceInCalendarDays, getISODay, parseISO } from "date-fns"
import { z } from "zod"
import type { DateString, NonEmptyString255 } from "../shared/schema.ts"
import type {
  OpeningHoursExceptionQueryRow,
  OpeningHoursQueryRow,
  OpeningHoursSeasonQueryRow,
} from "./opening-hours-queries.ts"
import {
  closedWeek,
  type OpeningHoursData,
  type OpeningHoursException,
  type OpeningHoursSeason,
  type OpeningIntervals,
  OpeningIntervalsJson,
  type OpeningWeek,
  OpeningWeekJson,
  openingWeekdays,
} from "./opening-hours-types.ts"
import { isPublicHoliday } from "./public-holidays.ts"

/**
 * Decodes the three queries' rows into what `openingHoursOn` reads: the
 * closed week while no row exists, and without a season or exception whose
 * JSON does not decode, as one written by a newer app version could be.
 */
export const decodeOpeningHours = (rows: {
  readonly openingHours: ReadonlyArray<
    Pick<OpeningHoursQueryRow, "weekJson" | "publicHolidaysCountry">
  >
  readonly seasons: ReadonlyArray<
    Pick<
      OpeningHoursSeasonQueryRow,
      "id" | "name" | "validFrom" | "validTo" | "weekJson"
    >
  >
  readonly exceptions: ReadonlyArray<
    Pick<
      OpeningHoursExceptionQueryRow,
      "id" | "dateFrom" | "dateTo" | "intervalsJson" | "note"
    >
  >
}): OpeningHoursData => {
  const [row] = rows.openingHours
  const week =
    row === undefined ? undefined : z.safeDecode(OpeningWeekJson, row.weekJson)
  return {
    week: week?.success === true ? week.data : closedWeek,
    publicHolidaysCountry: row?.publicHolidaysCountry ?? null,
    seasons: rows.seasons.flatMap((season): Array<OpeningHoursSeason> => {
      const decoded = z.safeDecode(OpeningWeekJson, season.weekJson)
      if (!decoded.success) return []
      return [
        {
          id: season.id,
          name: season.name,
          validFrom: season.validFrom,
          validTo: season.validTo,
          week: decoded.data,
        },
      ]
    }),
    exceptions: rows.exceptions.flatMap(
      (exception): Array<OpeningHoursException> => {
        const decoded = z.safeDecode(
          OpeningIntervalsJson,
          exception.intervalsJson
        )
        if (!decoded.success) return []
        return [
          {
            id: exception.id,
            dateFrom: exception.dateFrom,
            dateTo: exception.dateTo,
            intervals: decoded.data,
            note: exception.note,
          },
        ]
      }
    ),
  }
}

/** A day's hours and the rule they came from. */
export type DayOpeningHours =
  | {
      readonly source: "exception"
      readonly intervals: OpeningIntervals
      /** The exception's note. */
      readonly note: NonEmptyString255 | null
    }
  | { readonly source: "publicHoliday"; readonly intervals: OpeningIntervals }
  | {
      readonly source: "season"
      readonly intervals: OpeningIntervals
      /** The season's name. */
      readonly name: NonEmptyString255 | null
    }
  | { readonly source: "week"; readonly intervals: OpeningIntervals }

const closedDay: OpeningIntervals = []

const dayOf = (week: OpeningWeek, date: DateString): OpeningIntervals => {
  const weekday = openingWeekdays[getISODay(parseISO(date)) - 1]
  if (weekday === undefined) throw new Error(`Not a calendar date: ${date}`)
  return week[weekday]
}

/**
 * Of the rules whose inclusive range covers `date`, the most specific: the
 * shortest range, then the later start, then the greater id, so every device
 * and the site pick the same one whatever order the rows arrive in.
 */
const mostSpecific = <Rule extends { readonly id: string }>(
  rules: ReadonlyArray<Rule>,
  date: DateString,
  rangeOf: (rule: Rule) => readonly [from: DateString, to: DateString]
): Rule | undefined => {
  const length = (rule: Rule) => {
    const [from, to] = rangeOf(rule)
    return differenceInCalendarDays(parseISO(to), parseISO(from))
  }
  const isMoreSpecific = (rule: Rule, than: Rule): boolean => {
    if (length(rule) !== length(than)) return length(rule) < length(than)
    const [ruleFrom] = rangeOf(rule)
    const [thanFrom] = rangeOf(than)
    if (ruleFrom !== thanFrom) return ruleFrom > thanFrom
    return rule.id > than.id
  }
  return rules
    .filter((rule) => {
      const [from, to] = rangeOf(rule)
      return from <= date && date <= to
    })
    .reduce<Rule | undefined>(
      (best, rule) =>
        best === undefined || isMoreSpecific(rule, best) ? rule : best,
      undefined
    )
}

/**
 * The hours on `date` (opening-hours/0002): an exception covering it, else
 * closed on a public holiday of `publicHolidaysCountry`, else the day of a
 * season covering it, else the day of the base week. An exception beats a
 * holiday, so a business open on 28 October says so with an exception. The
 * weekday is the calendar date's own, so no time zone is involved.
 */
export const openingHoursOn = (
  date: DateString,
  hours: OpeningHoursData
): DayOpeningHours => {
  const exception = mostSpecific(hours.exceptions, date, (rule) => [
    rule.dateFrom,
    rule.dateTo,
  ])
  if (exception !== undefined)
    return {
      source: "exception",
      intervals: exception.intervals,
      note: exception.note,
    }

  if (
    hours.publicHolidaysCountry !== null &&
    isPublicHoliday(hours.publicHolidaysCountry, date)
  )
    return { source: "publicHoliday", intervals: closedDay }

  const season = mostSpecific(hours.seasons, date, (rule) => [
    rule.validFrom,
    rule.validTo,
  ])
  if (season !== undefined)
    return {
      source: "season",
      intervals: dayOf(season.week, date),
      name: season.name,
    }

  return { source: "week", intervals: dayOf(hours.week, date) }
}
