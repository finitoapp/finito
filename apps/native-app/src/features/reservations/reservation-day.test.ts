import {
  DateStringSchema,
  TimeOfDaySchema,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  dayBounds,
  defaultStartAt,
  fromReservationTimes,
  shiftDay,
  toReservationTimes,
} from "./reservation-day.ts"

const day = DateStringSchema.parse("2026-12-31")

describe("a reservation's day and times", () => {
  test("a day runs from its midnight to the next one, on the device's clock", () => {
    expect(dayBounds(day)).toEqual({
      from: new Date(2026, 11, 31).getTime(),
      to: new Date(2027, 0, 1).getTime(),
    })
    expect(shiftDay(day, 1)).toBe("2027-01-01")
    expect(shiftDay(day, -31)).toBe("2026-11-30")
  })

  test("a new reservation starts at the next half hour of the day, never past 23:30", () => {
    expect(defaultStartAt(day, new Date(2026, 10, 30, 14, 10))).toBe(
      new Date(2026, 11, 31, 14, 30).getTime()
    )
    expect(defaultStartAt(day, new Date(2026, 10, 30, 14, 30))).toBe(
      new Date(2026, 11, 31, 14, 30).getTime()
    )
    expect(defaultStartAt(day, new Date(2026, 10, 30, 14, 30, 5))).toBe(
      new Date(2026, 11, 31, 15, 0).getTime()
    )
    expect(defaultStartAt(day, new Date(2026, 10, 30, 23, 50))).toBe(
      new Date(2026, 11, 31, 23, 30).getTime()
    )
  })

  test("a date, a start and a length round-trip through epoch ms", () => {
    const draft = {
      date: day,
      time: TimeOfDaySchema.parse("19:00"),
      minutes: 90,
    }
    const times = toReservationTimes(draft)
    expect(times).toEqual({
      startAt: new Date(2026, 11, 31, 19, 0).getTime(),
      endAt: new Date(2026, 11, 31, 20, 30).getTime(),
    })
    expect(
      fromReservationTimes({
        startAt: TimestampMsSchema.parse(times?.startAt),
        endAt: TimestampMsSchema.parse(times?.endAt),
      })
    ).toEqual(draft)
  })

  test("no times until both the date and the start are picked", () => {
    expect(toReservationTimes({ date: day, time: null, minutes: 60 })).toBe(
      null
    )
    expect(
      toReservationTimes({
        date: null,
        time: TimeOfDaySchema.parse("19:00"),
        minutes: 60,
      })
    ).toBe(null)
  })
})
