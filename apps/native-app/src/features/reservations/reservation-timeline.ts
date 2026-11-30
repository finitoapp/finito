import type { Reservation } from "@payky/core/modules/reservation/reservation-types"
import type { TimeOfDay, TimestampMs } from "@payky/core/modules/shared/schema"
import { parse } from "date-fns"

/*
 * The wide window's timeline of a day: its hours across, on the device's wall
 * clock, so a daylight saving day keeps its 24 hour labels and a reservation
 * across the change is drawn an hour off.
 */

/** How wide an hour is drawn, in px. */
export const timelineHourWidth = 96

/** The day, `[from, to)` in epoch ms (`dayBounds`). */
interface Day {
  readonly from: TimestampMs
  readonly to: TimestampMs
}

/** Minutes from the day's midnight on the wall clock, clamped to the day. */
const minuteOfDay = (at: number, day: Day): number => {
  if (at <= day.from) return 0
  if (at >= day.to) return 24 * 60
  const date = new Date(at)
  return date.getHours() * 60 + date.getMinutes()
}

/**
 * The first hour drawn: 08:00, or earlier so that every start in `starts`
 * (epoch ms) and every opening in `opens` (the day's opening intervals)
 * shows; one from the day before starts the timeline at midnight. The
 * timeline always ends at the next midnight.
 */
export const timelineFirstHour = (
  day: Day,
  starts: ReadonlyArray<number>,
  opens: ReadonlyArray<TimeOfDay> = []
): number =>
  Math.floor(
    Math.min(
      8 * 60,
      ...starts.map((at) => minuteOfDay(at, day)),
      ...opens.map((time) =>
        minuteOfDay(parse(time, "HH:mm", new Date(day.from)).getTime(), day)
      )
    ) / 60
  )

/** Where a reservation's block sits, in px from the timeline's left edge. */
export const timelineBlock = (
  reservation: Pick<Reservation, "startAt" | "endAt">,
  day: Day,
  firstHour: number
): { readonly left: number; readonly width: number } => {
  const start = minuteOfDay(reservation.startAt, day)
  const end = minuteOfDay(reservation.endAt, day)
  return {
    left: ((start - firstHour * 60) / 60) * timelineHourWidth,
    width: (Math.max(end - start, 0) / 60) * timelineHourWidth,
  }
}

/**
 * Where the timeline opens scrolled, an hour before what it shows first: now
 * on today, else the first reservation's start, else its first hour.
 */
export const timelineScrollX = ({
  day,
  firstHour,
  now,
  firstStart,
}: {
  readonly day: Day
  readonly firstHour: number
  readonly now: number
  readonly firstStart: number | undefined
}): number => {
  const shown =
    now >= day.from && now < day.to
      ? minuteOfDay(now, day)
      : firstStart === undefined
        ? firstHour * 60
        : minuteOfDay(firstStart, day)
  return Math.max(0, ((shown - 60 - firstHour * 60) / 60) * timelineHourWidth)
}
