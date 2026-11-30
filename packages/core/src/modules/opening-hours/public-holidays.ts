import { addDays, format } from "date-fns"
import type { CountryCode } from "../legal-entity/legal-entity-types.ts"
import type { DateString } from "../shared/schema.ts"

/**
 * A day off by law: a fixed `MM-dd`, or a number of days from Easter Sunday.
 * `since` and `until` are the first and last years it is one, both inclusive,
 * for the years a law changed it. Hand-rolled for the two countries an account
 * can be in (opening-hours/0003); a holiday library would add hundreds of kB.
 */
interface Holiday {
  readonly on: string | { readonly easter: number }
  readonly since?: number
  readonly until?: number
}

const goodFriday = { easter: -2 }
const easterMonday = { easter: 1 }

/**
 * The days of rest of zákon 245/2000 Sb., § 1 and § 2 (state and other
 * holidays alike). Good Friday since zákon 359/2015 Sb.; the 2026 amendment
 * (59/2026 Sb.) added only a significant day, which is no day off.
 * https://www.zakonyprolidi.cz/cs/2000-245
 */
const czechHolidays: ReadonlyArray<Holiday> = [
  { on: "01-01" },
  { on: goodFriday, since: 2016 },
  { on: easterMonday },
  { on: "05-01" },
  { on: "05-08" },
  { on: "07-05" },
  { on: "07-06" },
  { on: "09-28" },
  { on: "10-28" },
  { on: "11-17" },
  { on: "12-24" },
  { on: "12-25" },
  { on: "12-26" },
]

/**
 * The days of rest (dni pracovného pokoja) of zákon 241/1993 Z. z., § 2, as
 * in force from 29 October 2026:
 * https://static.slov-lex.sk/static/SK/ZZ/1993/241/20261029.html. Two state
 * holidays stopped being days off: 1 September (Constitution Day) from 2024,
 * by 530/2023 Z. z., and 17 November from 1 November 2025, by 261/2025 Z. z.;
 * 28 October has been none since 1993. 261/2025 Z. z. also took 8 May and
 * 15 September off for 2026 alone (§ 4b), hence their two entries each.
 */
const slovakHolidays: ReadonlyArray<Holiday> = [
  { on: "01-01" },
  { on: "01-06" },
  { on: goodFriday },
  { on: easterMonday },
  { on: "05-01" },
  { on: "05-08", until: 2025 },
  { on: "05-08", since: 2027 },
  { on: "07-05" },
  { on: "08-29" },
  { on: "09-01", until: 2023 },
  { on: "09-15", until: 2025 },
  { on: "09-15", since: 2027 },
  { on: "11-01" },
  { on: "11-17", until: 2024 },
  { on: "12-24" },
  { on: "12-25" },
  { on: "12-26" },
]

const holidays = {
  CZ: czechHolidays,
  SK: slovakHolidays,
} satisfies Record<CountryCode, ReadonlyArray<Holiday>>

/** Easter Sunday of a Gregorian year, by Meeus/Jones/Butcher's algorithm. */
export const easterSunday = (year: number): Date => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1)
}

/** Whether `date` is a day off by law in `country`. */
export const isPublicHoliday = (
  country: CountryCode,
  date: DateString
): boolean => {
  const year = Number(date.slice(0, 4))
  const monthDay = date.slice(5)
  return holidays[country].some(
    (holiday) =>
      (holiday.since === undefined || holiday.since <= year) &&
      (holiday.until === undefined || year <= holiday.until) &&
      (typeof holiday.on === "string"
        ? holiday.on
        : format(addDays(easterSunday(year), holiday.on.easter), "MM-dd")) ===
        monthDay
  )
}
