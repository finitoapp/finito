import { resources } from "@payky/app-shared/i18n/resources"
import { describe, expect, test } from "vitest"
import { receiptPrinterFailureKeys } from "./receipt-printer-copy.ts"

const failureKeys = Object.values(receiptPrinterFailureKeys)

describe("receiptPrinterFailureKeys", () => {
  test("gives every failure its own message", () => {
    expect(new Set(failureKeys).size).toBe(failureKeys.length)
  })

  test.each(Object.entries(resources))(
    "has every failure's message in %s",
    (_language, translations) => {
      for (const key of failureKeys)
        expect(translations[key].length).toBeGreaterThan(0)
    }
  )
})
