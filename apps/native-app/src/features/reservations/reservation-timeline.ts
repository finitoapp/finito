import type { Reservation } from "@payky/core/modules/reservation/reservation-types"
import { type TimeOfDay, TimestampMs } from "@payky/core/modules/shared/schema"
import { parse, set } from "date-fns"

/*
 * The wide window's timeline of a day: its hours across, on the device's wall
 * clock, so a daylight saving day keeps its 24 hour labels and a reservation
 * across the change is drawn an hour off.
 */

/** How wide an hour is drawn at least, in px. */
export const timelineHourWidth = 72

/**
 * How wide each of `hours` is drawn in a `viewport` px wide: wide enough to
 * fill it on a wide window, never under `timelineHourWidth`, below which the
 * timeline scrolls instead. Whole px, so the filled hours never overflow it.
 */
export const timelineHourWidthIn = (viewport: number, hours: number): number =>
  hours <= 0
    ? timelineHourWidth
    : Math.max(timelineHourWidth, Math.floor(viewport / hours))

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

/** Where `at` (epoch ms) falls, in px from the timeline's left edge. */
export const timelineX = (
  at: number,
  day: Day,
  firstHour: number,
  hourWidth: number = timelineHourWidth
): number => ((minuteOfDay(at, day) - firstHour * 60) / 60) * hourWidth

/** Where a reservation's block sits, in px from the timeline's left edge. */
export const timelineBlock = (
  reservation: Pick<Reservation, "startAt" | "endAt">,
  day: Day,
  firstHour: number,
  hourWidth: number = timelineHourWidth
): { readonly left: number; readonly width: number } => {
  const left = timelineX(reservation.startAt, day, firstHour, hourWidth)
  const right = timelineX(reservation.endAt, day, firstHour, hourWidth)
  return { left, width: Math.max(right - left, 0) }
}

/** Minutes from midnight of an `HH:mm` time, `24:00` included. */
const minutesOf = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number)
  return hours * 60 + minutes
}

/**
 * The stretches of the timeline the business is closed, in px: before the
 * day's first opening, between two, and from the last closing to midnight;
 * the whole timeline on a day closed. `intervals` are the day's opening
 * intervals (`openingHoursOn`), sorted and apart.
 */
export const timelineClosedSpans = (
  intervals: ReadonlyArray<{ readonly opens: string; readonly closes: string }>,
  firstHour: number,
  hourWidth: number = timelineHourWidth
): ReadonlyArray<{ readonly left: number; readonly width: number }> => {
  const x = (minutes: number) => ((minutes - firstHour * 60) / 60) * hourWidth
  const spans: Array<{ readonly left: number; readonly width: number }> = []
  let from = firstHour * 60
  for (const { opens, closes } of [
    ...intervals,
    { opens: "24:00", closes: "24:00" },
  ]) {
    const to = minutesOf(opens)
    if (to > from) spans.push({ left: x(from), width: x(to) - x(from) })
    from = Math.max(from, minutesOf(closes))
  }
  return spans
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
  hourWidth = timelineHourWidth,
}: {
  readonly day: Day
  readonly firstHour: number
  readonly now: number
  readonly firstStart: number | undefined
  readonly hourWidth?: number
}): number => {
  const shown =
    now >= day.from && now < day.to
      ? minuteOfDay(now, day)
      : firstStart === undefined
        ? firstHour * 60
        : minuteOfDay(firstStart, day)
  return Math.max(0, ((shown - 60 - firstHour * 60) / 60) * hourWidth)
}

/**
 * The start a tap `x` px into a table's row picks (reservation/0007): the half
 * hour under it on the day's wall clock, no later than 23:30.
 */
export const timelineSlotAt = ({
  x,
  day,
  firstHour,
  hourWidth = timelineHourWidth,
}: {
  readonly x: number
  readonly day: Day
  readonly firstHour: number
  readonly hourWidth?: number
}): TimestampMs => {
  const halfHours = Number.isFinite(x) ? Math.floor((x / hourWidth) * 2) : 0
  const minutes = Math.min(
    23 * 60 + 30,
    firstHour * 60 + Math.max(0, halfHours) * 30
  )
  return TimestampMs(
    set(new Date(day.from), {
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
      seconds: 0,
      milliseconds: 0,
    }).getTime()
  )
}
