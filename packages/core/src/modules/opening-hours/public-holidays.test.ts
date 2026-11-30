import { eachDayOfInterval, format } from "date-fns"
import { describe, expect, test } from "vitest"
import type { CountryCode } from "../legal-entity/legal-entity-types.ts"
import { DateStringSchema } from "../shared/schema.ts"
import { easterSunday, isPublicHoliday } from "./public-holidays.ts"

const holidaysOf = (country: CountryCode, year: number) =>
  eachDayOfInterval({
    start: new Date(year, 0, 1),
    end: new Date(year, 11, 31),
  })
    .map((day) => DateStringSchema.parse(format(day, "yyyy-MM-dd")))
    .filter((date) => isPublicHoliday(country, date))

const isHoliday = (country: CountryCode, date: string) =>
  isPublicHoliday(country, DateStringSchema.parse(date))

describe("Easter Sunday", () => {
  test.each([
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
  ])("falls in %i on %s", (year, date) => {
    expect(format(easterSunday(year), "yyyy-MM-dd")).toBe(date)
  })
})

describe("Czech public holidays", () => {
  test("are these days in 2026", () => {
    expect(holidaysOf("CZ", 2026)).toEqual([
      "2026-01-01",
      "2026-04-03",
      "2026-04-06",
      "2026-05-01",
      "2026-05-08",
      "2026-07-05",
      "2026-07-06",
      "2026-09-28",
      "2026-10-28",
      "2026-11-17",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ])
  })

  test("are these days in 2027", () => {
    expect(holidaysOf("CZ", 2027)).toEqual([
      "2027-01-01",
      "2027-03-26",
      "2027-03-29",
      "2027-05-01",
      "2027-05-08",
      "2027-07-05",
      "2027-07-06",
      "2027-09-28",
      "2027-10-28",
      "2027-11-17",
      "2027-12-24",
      "2027-12-25",
      "2027-12-26",
    ])
  })

  test("have no Good Friday before 2016", () => {
    expect(isHoliday("CZ", "2015-04-03")).toBe(false)
    expect(isHoliday("CZ", "2016-03-25")).toBe(true)
  })
})

describe("Slovak public holidays", () => {
  test("are these days in 2026, without 8 May and 15 September", () => {
    expect(holidaysOf("SK", 2026)).toEqual([
      "2026-01-01",
      "2026-01-06",
      "2026-04-03",
      "2026-04-06",
      "2026-05-01",
      "2026-07-05",
      "2026-08-29",
      "2026-11-01",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ])
  })

  test("are these days in 2027, with 8 May and 15 September back", () => {
    expect(holidaysOf("SK", 2027)).toEqual([
      "2027-01-01",
      "2027-01-06",
      "2027-03-26",
      "2027-03-29",
      "2027-05-01",
      "2027-05-08",
      "2027-07-05",
      "2027-08-29",
      "2027-09-15",
      "2027-11-01",
      "2027-12-24",
      "2027-12-25",
      "2027-12-26",
    ])
  })

  test("had 1 September until 2023 and 17 November until 2024", () => {
    expect(isHoliday("SK", "2023-09-01")).toBe(true)
    expect(isHoliday("SK", "2024-09-01")).toBe(false)
    expect(isHoliday("SK", "2024-11-17")).toBe(true)
    expect(isHoliday("SK", "2025-11-17")).toBe(false)
  })
})
