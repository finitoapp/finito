import { createIdFromString, id } from "@evolu/common"
import { z } from "zod"
import { jsonCodec, standardSchemaToZod } from "../../zod-utils.ts"
import type { CountryCode } from "../legal-entity/legal-entity-types.ts"
import {
  type DateString,
  type NonEmptyString255,
  TimeOfDaySchema,
} from "../shared/schema.ts"

export const OpeningHoursIdRaw = id("OpeningHours")
export const OpeningHoursId = standardSchemaToZod(OpeningHoursIdRaw)
export type OpeningHoursId = typeof OpeningHoursIdRaw.Output

export const OpeningHoursSeasonIdRaw = id("OpeningHoursSeason")
export const OpeningHoursSeasonId = standardSchemaToZod(OpeningHoursSeasonIdRaw)
export type OpeningHoursSeasonId = typeof OpeningHoursSeasonIdRaw.Output

export const OpeningHoursExceptionIdRaw = id("OpeningHoursException")
export const OpeningHoursExceptionId = standardSchemaToZod(
  OpeningHoursExceptionIdRaw
)
export type OpeningHoursExceptionId = typeof OpeningHoursExceptionIdRaw.Output

/**
 * The one `openingHours` row of an opening hours owner. A constant, so two
 * devices setting hours up for the first time write the same row instead of
 * two; Evolu keys a row by its owner and id together, so the rows of two
 * accounts never meet.
 */
export const openingHoursId = createIdFromString<"OpeningHours">(
  "payky-opening-hours"
)

/**
 * When an interval closes: a time of day, or `24:00` for open till midnight.
 * Nothing runs past midnight (opening-hours/0002), so `24:00` is a closing
 * time only.
 */
export const ClosingTimeSchema = z.union([TimeOfDaySchema, z.literal("24:00")])
export type ClosingTime = z.output<typeof ClosingTimeSchema>

/** One stretch of a day the business is open, in schema.org's words. */
export const OpeningIntervalSchema = z
  .object({ opens: TimeOfDaySchema, closes: ClosingTimeSchema })
  .refine(({ opens, closes }) => opens < closes, {
    message: "An interval must close after it opens.",
    path: ["closes"],
  })
  .readonly()
export type OpeningInterval = z.output<typeof OpeningIntervalSchema>

/**
 * A day's intervals, each opening no earlier than the one before closed, so
 * the list is sorted and has no overlap; `[]` means closed. An unsorted list
 * is refused rather than sorted, because a transform would make the JSON codec
 * unable to encode: a form sorts its intervals by `opens` before it parses
 * them, and what remains is an overlap the day's error can name.
 */
export const OpeningIntervalsSchema = z
  .array(OpeningIntervalSchema)
  .refine(
    (intervals) =>
      intervals.every((interval, index) => {
        const previous = intervals[index - 1]
        return previous === undefined || previous.closes <= interval.opens
      }),
    "Intervals must not overlap."
  )
  .readonly()
export type OpeningIntervals = z.output<typeof OpeningIntervalsSchema>

/** The days of a week from Monday, as `getISODay` numbers them from 1. */
export const openingWeekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const
export type OpeningWeekday = (typeof openingWeekdays)[number]

export const OpeningWeekSchema = z
  .object({
    monday: OpeningIntervalsSchema,
    tuesday: OpeningIntervalsSchema,
    wednesday: OpeningIntervalsSchema,
    thursday: OpeningIntervalsSchema,
    friday: OpeningIntervalsSchema,
    saturday: OpeningIntervalsSchema,
    sunday: OpeningIntervalsSchema,
  })
  .readonly()
export type OpeningWeek = z.output<typeof OpeningWeekSchema>

/** `weekJson` as stored: read with `z.safeDecode`, written with `z.encode`. */
export const OpeningWeekJson = jsonCodec(OpeningWeekSchema)

/** `intervalsJson` as stored. */
export const OpeningIntervalsJson = jsonCodec(OpeningIntervalsSchema)

/** The week of an account that has set no hours up yet. */
export const closedWeek: OpeningWeek = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: [],
}

export interface OpeningHoursSeason {
  readonly id: OpeningHoursSeasonId
  readonly name: NonEmptyString255 | null
  readonly validFrom: DateString
  /** Inclusive. */
  readonly validTo: DateString
  readonly week: OpeningWeek
}

export interface OpeningHoursException {
  readonly id: OpeningHoursExceptionId
  readonly dateFrom: DateString
  /** Inclusive; equal to `dateFrom` for one day. */
  readonly dateTo: DateString
  /** `[]` means closed. */
  readonly intervals: OpeningIntervals
  readonly note: NonEmptyString255 | null
}

/** An account's opening hours, decoded: what `openingHoursOn` reads. */
export interface OpeningHoursData {
  readonly week: OpeningWeek
  /** Closed on this country's public holidays; `null`: they are ordinary days. */
  readonly publicHolidaysCountry: CountryCode | null
  readonly seasons: ReadonlyArray<OpeningHoursSeason>
  readonly exceptions: ReadonlyArray<OpeningHoursException>
}
