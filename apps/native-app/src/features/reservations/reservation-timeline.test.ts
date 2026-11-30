import {
  DateStringSchema,
  TimeOfDaySchema,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { dayBounds } from "./reservation-day.ts"
import {
  timelineBlock,
  timelineFirstHour,
  timelineHourWidth,
  timelineScrollX,
} from "./reservation-timeline.ts"

const day = dayBounds(DateStringSchema.parse("2026-12-01"))
const at = (hour: number, minute = 0, date = 1) =>
  TimestampMsSchema.parse(new Date(2026, 11, date, hour, minute).getTime())

describe("the day's timeline", () => {
  test("runs from 08:00, or earlier to show every reservation from its start, to midnight", () => {
    expect(timelineFirstHour(day, [])).toBe(8)
    expect(timelineFirstHour(day, [at(18), at(9, 30)])).toBe(8)
    expect(timelineFirstHour(day, [at(18), at(6, 30)])).toBe(6)
    expect(timelineFirstHour(day, [at(22, 0, 0)])).toBe(0)
  })

  test("starts earlier still when the business opens before 08:00", () => {
    const opens = [
      TimeOfDaySchema.parse("17:00"),
      TimeOfDaySchema.parse("06:30"),
    ]
    expect(timelineFirstHour(day, [at(18)], opens)).toBe(6)
  })

  test("places a reservation by its start and end, cut at the day's ends", () => {
    expect(
      timelineBlock({ startAt: at(18), endAt: at(20, 30) }, day, 8)
    ).toEqual({ left: 10 * timelineHourWidth, width: 2.5 * timelineHourWidth })
    expect(
      timelineBlock({ startAt: at(22), endAt: at(1, 0, 2) }, day, 8)
    ).toEqual({ left: 14 * timelineHourWidth, width: 2 * timelineHourWidth })
    expect(
      timelineBlock({ startAt: at(23, 0, 0), endAt: at(1) }, day, 0)
    ).toEqual({ left: 0, width: timelineHourWidth })
  })

  test("opens an hour before now on today, else before the first reservation", () => {
    const scroll = (now: number, firstStart?: number) =>
      timelineScrollX({ day, firstHour: 8, now, firstStart })

    expect(scroll(at(19, 30), at(12))).toBe(10.5 * timelineHourWidth)
    expect(scroll(at(10, 0, 2), at(18))).toBe(9 * timelineHourWidth)
    expect(scroll(at(10, 0, 2), at(8, 30))).toBe(0)
    expect(scroll(at(10, 0, 2))).toBe(0)
  })
})
