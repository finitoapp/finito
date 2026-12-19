import { accountantExportFileName } from "@payky/core/modules/accounting-export/accounting-export-actions"
import { DateStringSchema } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  exportPresetDays,
  exportRange,
  monthExportDays,
} from "./export-view.ts"

describe("the export's period (closing/0008)", () => {
  test("defaults to the last calendar month by the Prague day, or this month up to today", () => {
    expect(
      exportPresetDays("lastMonth", new Date("2026-12-10T10:00:00Z"))
    ).toEqual({ from: "2026-11-01", to: "2026-11-30" })
    // 00:30 on 1 December in Prague.
    expect(
      exportPresetDays("lastMonth", new Date("2026-11-30T23:30:00Z"))
    ).toEqual({ from: "2026-11-01", to: "2026-11-30" })
    expect(
      exportPresetDays("lastMonth", new Date("2027-01-15T10:00:00Z"))
    ).toEqual({ from: "2026-12-01", to: "2026-12-31" })
    expect(
      exportPresetDays("thisMonth", new Date("2026-12-10T10:00:00Z"))
    ).toEqual({ from: "2026-12-01", to: "2026-12-10" })
  })

  test("covers whole Prague days, reversed days swapped", () => {
    const range = exportRange({
      from: DateStringSchema.parse("2026-11-30"),
      to: DateStringSchema.parse("2026-11-01"),
    })
    expect(range).toEqual({
      from: Date.parse("2026-10-31T23:00:00Z"),
      to: Date.parse("2026-11-30T23:00:00Z"),
    })
    expect(accountantExportFileName({ ...range, detail: "records" })).toBe(
      "doklady-2026-11-01_2026-11-30.csv"
    )
  })
})

describe("the export of one day (closing/0016)", () => {
  test("starts on today by the Prague day and covers that day whole", () => {
    const days = exportPresetDays("today", new Date("2026-12-10T23:30:00Z"))
    expect(days).toEqual({ from: "2026-12-11", to: "2026-12-11" })
    expect(exportRange(days)).toEqual({
      from: Date.parse("2026-12-10T23:00:00Z"),
      to: Date.parse("2026-12-11T23:00:00Z"),
    })
  })
})

describe("the export from Documents (navigation/0020)", () => {
  test("covers the month on screen, up to today while it runs", () => {
    const now = new Date("2026-12-16T10:00:00Z")
    expect(monthExportDays(new Date(2026, 10, 1), now)).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    })
    expect(monthExportDays(new Date(2026, 11, 1), now)).toEqual({
      from: "2026-12-01",
      to: "2026-12-16",
    })
  })
})
