import { dateToDateString } from "@payky/core/modules/shared/date-string-utils"
import {
  type DateString,
  type TimeOfDay,
  TimeOfDaySchema,
  type TimestampMs,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import { format, parse } from "date-fns"

/** One end of an offer's validity as the screen holds it: either half may be unpicked. */
export interface ValidityDraft {
  readonly date: DateString | null
  readonly time: TimeOfDay | null
}

export type ValidityBound = "from" | "to"
export type ValidityDrafts = Readonly<Record<ValidityBound, ValidityDraft>>

/** The time a bound takes when only its date is picked, so the whole day counts. */
export const validityDefaultTimes = {
  from: TimeOfDaySchema.parse("00:00"),
  to: TimeOfDaySchema.parse("23:59"),
} as const satisfies Record<ValidityBound, TimeOfDay>

/**
 * A date and a time on the device's clock as epoch ms: `null` until the date
 * is picked, its bound's default time while the time is not.
 */
export const toValidityMs = (
  { date, time }: ValidityDraft,
  bound: ValidityBound
): TimestampMs | null =>
  date === null
    ? null
    : // An impossible date (Invalid Date) or one before 1970 reads as unset.
      (TimestampMsSchema.safeParse(
        parse(
          `${date} ${time ?? validityDefaultTimes[bound]}`,
          "yyyy-MM-dd HH:mm",
          new Date()
        ).getTime()
      ).data ?? null)

/** A stored bound back as the device's date and time. */
export const fromValidityMs = (ms: TimestampMs | null): ValidityDraft =>
  ms === null
    ? { date: null, time: null }
    : {
        date: dateToDateString(new Date(ms)),
        time: TimeOfDaySchema.parse(format(ms, "HH:mm")),
      }

/** Both bounds in epoch ms, and whether the end comes before the start, which is not saved. */
export const parseValidity = (drafts: ValidityDrafts) => {
  const validFrom = toValidityMs(drafts.from, "from")
  const validTo = toValidityMs(drafts.to, "to")
  return {
    validFrom,
    validTo,
    backwards: validFrom !== null && validTo !== null && validTo < validFrom,
  }
}
