import { describe, expect, test } from "vitest"

import {
  csvAmount,
  csvDay,
  csvDecimal,
  csvTime,
  formatCsv,
} from "./csv-utils.ts"

describe("formatCsv", () => {
  test("writes a byte order mark, a header, semicolons, CRLF and RFC 4180 quoting", () => {
    const csv = formatCsv(
      [
        ["Název", (row: { name: string; count: number | null }) => row.name],
        ["Počet", (row) => row.count],
      ],
      [
        { name: 'Bar; "terasa"', count: 2 },
        { name: "řádek\n2", count: null },
      ]
    )

    expect(csv).toBe('﻿Název;Počet\r\n"Bar; ""terasa""";2\r\n"řádek\n2";\r\n')
  })
})

describe("csvAmount", () => {
  test("writes every fraction digit of the currency with a decimal comma and no grouping", () => {
    expect(csvAmount(123_456, "CZK")).toBe("1234,56")
    expect(csvAmount(-5, "CZK")).toBe("-0,05")
    expect(csvAmount(0, "EUR")).toBe("0,00")
    expect(csvAmount(100_000_000, "BTC")).toBe("1,00000000")
  })
})

describe("csvTime", () => {
  test("writes the moment in Prague, summer and winter time", () => {
    expect(csvTime(Date.parse("2026-06-30T22:30:05Z"))).toBe(
      "2026-07-01 00:30:05"
    )
    expect(csvTime(Date.parse("2026-12-31T23:00:00Z"))).toBe(
      "2027-01-01 00:00:00"
    )
    expect(csvDay(Date.parse("2026-06-30T22:30:05Z"))).toBe("2026-07-01")
    expect(csvDecimal(1_550_000.5)).toBe("1550000,5")
  })
})
