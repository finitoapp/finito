import {
  DateStringSchema,
  TimeOfDaySchema,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  fromValidityMs,
  parseValidity,
  toValidityMs,
} from "./offer-validity.ts"

const date = DateStringSchema.parse("2026-12-02")
const time = TimeOfDaySchema.parse("11:30")

describe("an offer's validity", () => {
  test("a date and a time on the device's clock round-trip through epoch ms", () => {
    const ms = toValidityMs({ date, time }, "from")
    expect(ms).toBe(new Date(2026, 11, 2, 11, 30).getTime())
    expect(fromValidityMs(ms)).toEqual({ date, time })
    expect(fromValidityMs(null)).toEqual({ date: null, time: null })
  })

  test("a date alone counts the whole day, a time alone sets nothing", () => {
    expect(toValidityMs({ date, time: null }, "from")).toBe(
      new Date(2026, 11, 2, 0, 0).getTime()
    )
    expect(toValidityMs({ date, time: null }, "to")).toBe(
      new Date(2026, 11, 2, 23, 59).getTime()
    )
    expect(toValidityMs({ date: null, time }, "from")).toBeNull()
  })

  test("an end before the start is backwards, one on the same day's whole day is not", () => {
    const day = { date, time: null }
    expect(parseValidity({ from: day, to: day }).backwards).toBe(false)
    expect(
      parseValidity({
        from: { date, time },
        to: { date, time: TimeOfDaySchema.parse("11:29") },
      }).backwards
    ).toBe(true)
    expect(
      parseValidity({ from: { date, time }, to: { date: null, time: null } })
        .backwards
    ).toBe(false)
  })
})
