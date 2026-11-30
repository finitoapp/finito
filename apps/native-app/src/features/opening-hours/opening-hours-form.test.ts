import { closedWeek } from "@payky/core/modules/opening-hours/opening-hours-types"
import {
  type TimeOfDay,
  TimeOfDaySchema,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { parseDraftDay, parseDraftWeek } from "./opening-hours-form.ts"

const time = (value: string): TimeOfDay => TimeOfDaySchema.parse(value)

describe("the opening hours form", () => {
  test("a day saves its intervals sorted, and says what is wrong otherwise", () => {
    expect(
      parseDraftDay([
        { opens: time("13:00"), closes: "24:00" },
        { opens: time("09:00"), closes: time("12:00") },
      ])
    ).toEqual({
      ok: true,
      value: [
        { opens: "09:00", closes: "12:00" },
        { opens: "13:00", closes: "24:00" },
      ],
    })
    expect(parseDraftDay([{ opens: time("09:00"), closes: null }])).toEqual({
      ok: false,
      error: "missingTime",
    })
    expect(
      parseDraftDay([{ opens: time("12:00"), closes: time("09:00") }])
    ).toEqual({ ok: false, error: "closesBeforeOpens" })
    expect(
      parseDraftDay([
        { opens: time("09:00"), closes: time("12:00") },
        { opens: time("11:00"), closes: time("14:00") },
      ])
    ).toEqual({ ok: false, error: "overlap" })
  })

  test("a week saves only when every day is right", () => {
    const monday = [
      { opens: time("13:00"), closes: time("17:00") },
      { opens: time("08:00"), closes: time("12:00") },
    ]
    expect(parseDraftWeek({ ...closedWeek, monday })).toEqual({
      ...closedWeek,
      monday: [
        { opens: "08:00", closes: "12:00" },
        { opens: "13:00", closes: "17:00" },
      ],
    })
    expect(
      parseDraftWeek({ ...closedWeek, sunday: [{ opens: null, closes: null }] })
    ).toBeNull()
  })
})
