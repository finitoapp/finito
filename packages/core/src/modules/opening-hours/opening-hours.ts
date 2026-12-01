import { z } from "zod"
import { CountryCodeSchema } from "../legal-entity/legal-entity-types.ts"
import {
  DateStringSchema,
  type InferTable,
  NonEmptyString255Schema,
} from "../shared/schema.ts"
import {
  OpeningHoursExceptionId,
  OpeningHoursId,
  OpeningHoursSeasonId,
} from "./opening-hours-types.ts"

/*
 * The three tables live under the account's opening hours owner only
 * (opening-hours/0005). Its readonly half would read every value a row ever
 * held, deleted ones too, so everything written here is treated as public
 * from the first write, a note and a season's name included; a business site
 * gets the hours pushed (business-site/0009). `opening-hours-actions.ts` is
 * their one writer.
 */

/** The base week and the holiday country: one row, at `openingHoursId`. */
export const openingHours = {
  id: OpeningHoursId,
  /** `OpeningWeekJson`. */
  weekJson: z.string(),
  /** Closed on this country's public holidays; `null`: they are ordinary days. */
  publicHolidaysCountry: CountryCodeSchema.nullable(),
} as const

export type OpeningHoursRow = InferTable<typeof openingHours>

/** A week that replaces the base week between two dates. */
export const openingHoursSeason = {
  id: OpeningHoursSeasonId,
  /** Public. */
  name: NonEmptyString255Schema.nullable(),
  validFrom: DateStringSchema,
  /** Inclusive. */
  validTo: DateStringSchema,
  /** `OpeningWeekJson`. */
  weekJson: z.string(),
} as const

export type OpeningHoursSeasonRow = InferTable<typeof openingHoursSeason>

/** Other hours, or closed, on every day of a date range. */
export const openingHoursException = {
  id: OpeningHoursExceptionId,
  dateFrom: DateStringSchema,
  /** Inclusive; equal to `dateFrom` for one day. */
  dateTo: DateStringSchema,
  /** `OpeningIntervalsJson`; `[]` means closed. */
  intervalsJson: z.string(),
  /** Public. */
  note: NonEmptyString255Schema.nullable(),
} as const

export type OpeningHoursExceptionRow = InferTable<typeof openingHoursException>
