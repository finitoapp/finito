import { describe, expect, test } from "vitest"

import { NumberingCodeIndex } from "../shared/numbering.ts"
import { DateStringSchema } from "../shared/schema.ts"
import {
  createSpecificSymbol,
  createVariableSymbolFromSerialNumber,
} from "./payment-symbol-utils.ts"

describe("createVariableSymbolFromSerialNumber", () => {
  test("is the serial number as digits", () => {
    expect(createVariableSymbolFromSerialNumber(1)).toBe("1")
    expect(createVariableSymbolFromSerialNumber(20_260_001)).toBe("20260001")
  })
})

describe("createSpecificSymbol", () => {
  test("is the date as YYMMDD and the code's index on four digits", () => {
    const date = DateStringSchema.decode("2026-12-15")

    expect(createSpecificSymbol(date, NumberingCodeIndex(2))).toBe("2612150002")
    expect(createSpecificSymbol(date, NumberingCodeIndex(1))).not.toBe(
      createSpecificSymbol(date, NumberingCodeIndex(2))
    )
    expect(createSpecificSymbol(date, NumberingCodeIndex(27))).toBe(
      "2612150027"
    )
  })

  test("keeps the same width through the last code", () => {
    const date = DateStringSchema.decode("2026-12-15")

    expect(createSpecificSymbol(date, NumberingCodeIndex(99))).toBe(
      "2612150099"
    )
    expect(createSpecificSymbol(date, NumberingCodeIndex(100))).toBe(
      "2612150100"
    )
    expect(createSpecificSymbol(date, NumberingCodeIndex(9999))).toBe(
      "2612159999"
    )
  })

  test("is the date alone for a payment numbered under no code", () => {
    expect(
      createSpecificSymbol(DateStringSchema.decode("2026-09-13"), null)
    ).toBe("260913")
  })

  test("keeps the leading zeros of single-digit months and days", () => {
    // The whole point of the slices: a naive `getMonth() + 1` build would
    // produce "2619" here, which no bank would match back to this payment.
    expect(
      createSpecificSymbol(DateStringSchema.decode("2026-01-09"), null)
    ).toBe("260109")
  })

  test("handles a turn-of-century year", () => {
    expect(
      createSpecificSymbol(DateStringSchema.decode("2000-12-31"), null)
    ).toBe("001231")
  })
})
