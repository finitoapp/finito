import { dateToDateString } from "@payky/core/modules/shared/date-string-utils"
import {
  type DateString,
  type TimeOfDay,
  TimeOfDaySchema,
  type TimestampMs,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import { addDays, format, parse, parseISO, set, startOfDay } from "date-fns"

/*
 * Days and times of the reservation screens, on the device's clock
 * (reservation/0003): a day runs from its midnight to the next one, which a
 * daylight saving change makes 23 or 25 hours long.
 */

/** The duration chips of the reservation screen, in minutes. */
export const reservationDurations: ReadonlyArray<number> = [60, 90, 120, 180]

/** Epoch ms of a day's midnight and of the next one, the day being `[from, to)`. */
export const dayBounds = (
  day: DateString
): { readonly from: TimestampMs; readonly to: TimestampMs } => {
  const start = startOfDay(parseISO(day))
  return {
    from: TimestampMsSchema.parse(start.getTime()),
    to: TimestampMsSchema.parse(addDays(start, 1).getTime()),
  }
}

/** The day `days` after `day`, before it when negative. */
export const shiftDay = (day: DateString, days: number): DateString =>
  dateToDateString(addDays(parseISO(day), days))

/**
 * Where a new reservation starts on `day`: `now`'s time of day rounded up to
 * the next half hour, at most 23:30, so it never slips into the next day.
 */
export const defaultStartAt = (day: DateString, now: Date): TimestampMs => {
  const minutes =
    now.getHours() * 60 +
    now.getMinutes() +
    (now.getSeconds() > 0 || now.getMilliseconds() > 0 ? 1 : 0)
  const rounded = Math.min(Math.ceil(minutes / 30) * 30, 23 * 60 + 30)
  return TimestampMsSchema.parse(
    set(parseISO(day), {
      hours: Math.floor(rounded / 60),
      minutes: rounded % 60,
      seconds: 0,
      milliseconds: 0,
    }).getTime()
  )
}

/** A reservation's start and length as the screen edits them. */
export interface ReservationTimesDraft {
  readonly date: DateString | null
  readonly time: TimeOfDay | null
  readonly minutes: number
}

/** The draft in epoch ms; `null` until both the date and the start are picked. */
export const toReservationTimes = ({
  date,
  time,
  minutes,
}: ReservationTimesDraft): {
  readonly startAt: TimestampMs
  readonly endAt: TimestampMs
} | null => {
  if (date === null || time === null) return null
  const start = parse(`${date} ${time}`, "yyyy-MM-dd HH:mm", new Date())
  const startAt = TimestampMsSchema.safeParse(start.getTime())
  const endAt = TimestampMsSchema.safeParse(start.getTime() + minutes * 60_000)
  return startAt.success && endAt.success
    ? { startAt: startAt.data, endAt: endAt.data }
    : null
}

/** A stored start and end back as the draft. */
export const fromReservationTimes = ({
  startAt,
  endAt,
}: {
  readonly startAt: TimestampMs
  readonly endAt: TimestampMs
}): ReservationTimesDraft => ({
  date: dateToDateString(new Date(startAt)),
  time: TimeOfDaySchema.parse(format(startAt, "HH:mm")),
  minutes: Math.round((endAt - startAt) / 60_000),
})
