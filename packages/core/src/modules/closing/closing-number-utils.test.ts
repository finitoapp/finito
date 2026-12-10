import { describe, expect, test } from "vitest"

import {
  defaultStartDay,
  formatClosingNumber,
  startDayCutoff,
} from "./closing-number-utils.ts"

describe("closing numbers and the start day", () => {
  test("a closing number is Z, the year and a four-digit serial", () => {
    expect(formatClosingNumber({ year: 2027, serial: 1 })).toBe("Z-2027-0001")
    expect(formatClosingNumber({ year: 2027, serial: 12_345 })).toBe(
      "Z-2027-12345"
    )
  })

  test("the default start day is the 1st of the month in Prague", () => {
    expect(defaultStartDay(new Date("2026-06-05T12:00:00.000Z"))).toBe(
      "2026-06-01"
    )
    expect(defaultStartDay(new Date("2026-12-31T23:30:00.000Z"))).toBe(
      "2027-01-01"
    )
  })

  test("a start day's cutoff is its Prague midnight, and a malformed day has none", () => {
    expect(startDayCutoff("2026-06-01")).toBe(
      Date.parse("2026-05-31T22:00:00.000Z")
    )
    expect(startDayCutoff("2026-01-01")).toBe(
      Date.parse("2025-12-31T23:00:00.000Z")
    )
    expect(startDayCutoff("2026-02-30")).toBeNull()
    expect(startDayCutoff("1. 6. 2026")).toBeNull()
  })
})
