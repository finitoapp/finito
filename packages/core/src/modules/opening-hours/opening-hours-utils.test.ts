import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  DateStringSchema,
  NonEmptyString255,
  TimeOfDaySchema,
} from "../shared/schema.ts"
import {
  closedWeek,
  type OpeningHoursData,
  type OpeningHoursException,
  type OpeningHoursSeason,
  type OpeningIntervals,
  OpeningIntervalsJson,
  OpeningWeekJson,
} from "./opening-hours-types.ts"
import { decodeOpeningHours, openingHoursOn } from "./opening-hours-utils.ts"

const date = (value: string) => DateStringSchema.parse(value)

const hours = (opens: string, closes: string): OpeningIntervals => [
  {
    opens: TimeOfDaySchema.parse(opens),
    closes: TimeOfDaySchema.parse(closes),
  },
]

const nineToFive = hours("09:00", "17:00")
const tenToTen = hours("10:00", "22:00")
const morning = hours("08:00", "12:00")

// 2026-07-01 and 2026-10-28 are Wednesdays.
const base: OpeningHoursData = {
  week: { ...closedWeek, wednesday: nineToFive, friday: nineToFive },
  publicHolidaysCountry: null,
  seasons: [],
  exceptions: [],
}

const season = (
  name: string,
  validFrom: string,
  validTo: string,
  intervals: OpeningIntervals = tenToTen
): OpeningHoursSeason => ({
  id: createIdFromString<"OpeningHoursSeason">(name),
  name: NonEmptyString255(name),
  validFrom: date(validFrom),
  validTo: date(validTo),
  week: { ...closedWeek, wednesday: intervals, friday: intervals },
})

const exception = (
  note: string,
  dateFrom: string,
  dateTo: string,
  intervals: OpeningIntervals = []
): OpeningHoursException => ({
  id: createIdFromString<"OpeningHoursException">(note),
  dateFrom: date(dateFrom),
  dateTo: date(dateTo),
  intervals,
  note: NonEmptyString255(note),
})

describe("openingHoursOn", () => {
  test("takes the base week's day when no other rule covers the date", () => {
    expect(openingHoursOn(date("2026-07-01"), base)).toEqual({
      source: "week",
      intervals: nineToFive,
    })
    expect(openingHoursOn(date("2026-07-02"), base)).toEqual({
      source: "week",
      intervals: [],
    })
  })

  test("takes a covering season's day over the base week", () => {
    const summer = season("Summer", "2026-06-01", "2026-08-31")

    expect(
      openingHoursOn(date("2026-07-01"), { ...base, seasons: [summer] })
    ).toEqual({ source: "season", intervals: tenToTen, name: "Summer" })
    expect(
      openingHoursOn(date("2026-09-02"), { ...base, seasons: [summer] })
    ).toEqual({ source: "week", intervals: nineToFive })
  })

  test("closes on a public holiday of the chosen country, over a season", () => {
    const autumn = season("Autumn", "2026-09-01", "2026-11-30")

    expect(
      openingHoursOn(date("2026-10-28"), {
        ...base,
        publicHolidaysCountry: "CZ",
        seasons: [autumn],
      })
    ).toEqual({ source: "publicHoliday", intervals: [] })
  })

  test("treats a public holiday as an ordinary day when no country is chosen", () => {
    expect(openingHoursOn(date("2026-10-28"), base)).toEqual({
      source: "week",
      intervals: nineToFive,
    })
  })

  test("takes a covering exception over a public holiday and a season", () => {
    const autumn = season("Autumn", "2026-09-01", "2026-11-30")
    const openOnTheHoliday = exception(
      "Open on the holiday",
      "2026-10-28",
      "2026-10-28",
      morning
    )

    expect(
      openingHoursOn(date("2026-10-28"), {
        ...base,
        publicHolidaysCountry: "CZ",
        seasons: [autumn],
        exceptions: [openOnTheHoliday],
      })
    ).toEqual({
      source: "exception",
      intervals: morning,
      note: "Open on the holiday",
    })
  })

  test("counts both ends of a range as covered", () => {
    const data = {
      ...base,
      exceptions: [exception("Leave", "2026-08-01", "2026-08-14")],
    }
    const sources = [
      "2026-07-31",
      "2026-08-01",
      "2026-08-14",
      "2026-08-15",
    ].map((day) => openingHoursOn(date(day), data).source)

    expect(sources).toEqual(["week", "exception", "exception", "week"])
  })

  test("takes the shortest of several covering exceptions", () => {
    const data = {
      ...base,
      exceptions: [
        exception("Leave", "2026-08-01", "2026-08-14"),
        exception("Open in the morning", "2026-08-07", "2026-08-07", morning),
      ],
    }

    expect(openingHoursOn(date("2026-08-07"), data)).toMatchObject({
      intervals: morning,
      note: "Open in the morning",
    })
    expect(openingHoursOn(date("2026-08-06"), data)).toMatchObject({
      intervals: [],
      note: "Leave",
    })
  })

  test("takes the shortest of several covering seasons", () => {
    const data = {
      ...base,
      seasons: [
        season("Summer", "2026-06-01", "2026-09-30"),
        season("August", "2026-08-01", "2026-08-31", morning),
      ],
    }

    expect(openingHoursOn(date("2026-08-07"), data)).toEqual({
      source: "season",
      intervals: morning,
      name: "August",
    })
  })

  test("breaks a tie in length by the later start", () => {
    const data = {
      ...base,
      exceptions: [
        exception("Later", "2026-08-06", "2026-08-08"),
        exception("Earlier", "2026-08-05", "2026-08-07"),
      ],
    }

    expect(openingHoursOn(date("2026-08-07"), data)).toMatchObject({
      note: "Later",
    })
  })

  test("breaks a tie in range by the greater id, whatever the rows' order", () => {
    const first = exception("First", "2026-08-07", "2026-08-07")
    const second = exception("Second", "2026-08-07", "2026-08-07")
    const winner = first.id > second.id ? first : second

    for (const exceptions of [
      [first, second],
      [second, first],
    ]) {
      expect(
        openingHoursOn(date("2026-08-07"), { ...base, exceptions })
      ).toMatchObject({ note: winner.note })
    }
  })
})

describe("decodeOpeningHours", () => {
  test("gives the closed week and no holiday country while no row exists", () => {
    expect(
      decodeOpeningHours({ openingHours: [], seasons: [], exceptions: [] })
    ).toEqual({
      week: closedWeek,
      publicHolidaysCountry: null,
      seasons: [],
      exceptions: [],
    })
  })

  test("decodes the rows' JSON and skips a row whose JSON does not decode", () => {
    const summer = season("Summer", "2026-06-01", "2026-08-31")
    const leave = exception("Leave", "2026-08-01", "2026-08-14")

    const decoded = decodeOpeningHours({
      openingHours: [
        {
          weekJson: z.encode(OpeningWeekJson, base.week),
          publicHolidaysCountry: "SK",
        },
      ],
      seasons: [
        { ...summer, weekJson: z.encode(OpeningWeekJson, summer.week) },
        { ...summer, id: createIdFromString("Bad"), weekJson: "{" },
      ],
      exceptions: [
        {
          ...leave,
          intervalsJson: z.encode(OpeningIntervalsJson, leave.intervals),
        },
        {
          ...leave,
          id: createIdFromString("Overlap"),
          intervalsJson: JSON.stringify([...nineToFive, ...morning]),
        },
      ],
    })

    expect(decoded).toEqual({
      week: base.week,
      publicHolidaysCountry: "SK",
      seasons: [summer],
      exceptions: [leave],
    })
  })
})
