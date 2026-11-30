import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  closedWeek,
  OpeningIntervalSchema,
  OpeningIntervalsSchema,
  OpeningWeekJson,
  OpeningWeekSchema,
} from "./opening-hours-types.ts"

describe("opening interval", () => {
  test.each([
    ["09:00", "17:00"],
    ["00:00", "23:59"],
    ["18:00", "24:00"],
  ])("accepts %s–%s", (opens, closes) => {
    expect(OpeningIntervalSchema.safeParse({ opens, closes }).success).toBe(
      true
    )
  })

  test.each([
    ["24:00 as an opening time", "24:00", "24:00"],
    ["an hour without its leading zero", "9:00", "17:00"],
    ["an hour past 24", "09:00", "25:00"],
    ["a closing time past 24:00", "09:00", "24:01"],
  ])("refuses %s", (_case, opens, closes) => {
    expect(OpeningIntervalSchema.safeParse({ opens, closes }).success).toBe(
      false
    )
  })

  test.each([
    ["at", "12:00", "12:00"],
    ["before", "17:00", "09:00"],
  ])(
    "refuses an interval that closes %s its opening",
    (_case, opens, closes) => {
      expect(OpeningIntervalSchema.safeParse({ opens, closes }).success).toBe(
        false
      )
    }
  )
})

describe("opening intervals of a day", () => {
  test("accept no interval, which means closed", () => {
    expect(OpeningIntervalsSchema.safeParse([]).success).toBe(true)
  })

  test("accept sorted intervals that touch or leave a gap", () => {
    expect(
      OpeningIntervalsSchema.safeParse([
        { opens: "08:00", closes: "12:00" },
        { opens: "12:00", closes: "13:00" },
        { opens: "14:00", closes: "24:00" },
      ]).success
    ).toBe(true)
  })

  test("refuse overlapping intervals", () => {
    expect(
      OpeningIntervalsSchema.safeParse([
        { opens: "08:00", closes: "12:00" },
        { opens: "11:00", closes: "15:00" },
      ]).success
    ).toBe(false)
  })

  test("refuse intervals out of order", () => {
    expect(
      OpeningIntervalsSchema.safeParse([
        { opens: "14:00", closes: "18:00" },
        { opens: "08:00", closes: "12:00" },
      ]).success
    ).toBe(false)
  })
})

describe("opening week", () => {
  test("the week codec round-trips a week", () => {
    const week = OpeningWeekSchema.parse({
      ...closedWeek,
      monday: [
        { opens: "08:00", closes: "12:00" },
        { opens: "13:00", closes: "17:00" },
      ],
      saturday: [{ opens: "09:00", closes: "24:00" }],
    })

    const json = z.encode(OpeningWeekJson, week)

    expect(z.decode(OpeningWeekJson, json)).toEqual(week)
  })

  test("the week codec refuses malformed JSON and a missing day", () => {
    expect(z.safeDecode(OpeningWeekJson, "{").success).toBe(false)
    expect(
      z.safeDecode(OpeningWeekJson, JSON.stringify({ monday: [] })).success
    ).toBe(false)
  })
})
