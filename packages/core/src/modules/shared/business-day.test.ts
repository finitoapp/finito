import { describe, expect, test } from "vitest"

import {
  businessDayOf,
  businessDayStart,
  isSameBusinessDay,
} from "./business-day.ts"

// Vitest runs with TZ=Europe/Prague (vite.config.ts).

describe("a business day ends at the account's hour", () => {
  test("counts what comes before the hour to the day before, across a month's end too", () => {
    const dayOf = (at: string) => businessDayOf(new Date(at), 4)
    expect(dayOf("2026-12-28T03:59:59")).toEqual(new Date(2026, 11, 27))
    expect(dayOf("2026-12-28T04:00:00")).toEqual(new Date(2026, 11, 28))
    expect(dayOf("2027-01-01T01:00:00")).toEqual(new Date(2026, 11, 31))
    expect(
      isSameBusinessDay(
        new Date("2026-12-27T23:00:00"),
        new Date("2026-12-28T01:00:00"),
        4
      )
    ).toBe(true)
  })

  test("is the calendar day when it ends at midnight", () => {
    expect(businessDayOf(new Date("2026-12-28T00:00:00"), 0)).toEqual(
      new Date(2026, 11, 28)
    )
    expect(businessDayStart(new Date(2026, 11, 28), 0)).toEqual(
      new Date(2026, 11, 28)
    )
  })

  test("goes by the clock on the wall when the time changes", () => {
    // 29 March skips 02:00–03:00, so 04:30 is 3.5 hours after midnight.
    expect(businessDayOf(new Date("2026-03-29T04:30:00+02:00"), 4)).toEqual(
      new Date(2026, 2, 29)
    )
    // 25 October has 02:00–03:00 twice; both belong to the day before.
    for (const at of ["2026-10-25T02:30:00+02:00", "2026-10-25T02:30:00+01:00"])
      expect(businessDayOf(new Date(at), 3)).toEqual(new Date(2026, 9, 24))
    expect(businessDayStart(new Date(2026, 9, 25), 4)).toEqual(
      new Date("2026-10-25T04:00:00+01:00")
    )
  })
})
