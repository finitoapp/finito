import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { DeviceId } from "../device/device-types.ts"
import {
  chooseSeriesCode,
  createTaxDocumentId,
  deriveSeriesCode,
  formatDocumentNumber,
  nextSerial,
  seriesCodeToIssueWith,
} from "./tax-document-number-utils.ts"
import { SeriesCode } from "./tax-document-types.ts"

const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId

describe("deriveSeriesCode", () => {
  test("gives a device four Crockford characters that never change", () => {
    expect(deriveSeriesCode(till, 0)).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}$/u)
    expect(deriveSeriesCode(till, 0)).toBe(deriveSeriesCode(till, 0))
  })

  test("gives another device and another salt another code", () => {
    expect(deriveSeriesCode(phone, 0)).not.toBe(deriveSeriesCode(till, 0))
    expect(deriveSeriesCode(till, 1)).not.toBe(deriveSeriesCode(till, 0))
  })
})

describe("chooseSeriesCode", () => {
  test("takes the device's own code while no other device holds it", () => {
    expect(chooseSeriesCode(till, new Set())).toBe(deriveSeriesCode(till, 0))
  })

  test("derives a different code when another device holds the first one", () => {
    const held = new Set<string>([deriveSeriesCode(till, 0)])

    const chosen = chooseSeriesCode(till, held)

    expect(chosen).toBe(deriveSeriesCode(till, 1))
    expect(held.has(chosen)).toBe(false)
  })
})

describe("seriesCodeToIssueWith", () => {
  const [earlier, later] = till < phone ? [till, phone] : [phone, till]
  const sharedCode = deriveSeriesCode(earlier, 0)

  test("derives a code for a device that holds none", () => {
    expect(seriesCodeToIssueWith(till, [])).toEqual({
      code: deriveSeriesCode(till, 0),
      isNew: true,
    })
  })

  test("keeps the code the device holds", () => {
    expect(
      seriesCodeToIssueWith(till, [
        { id: till, documentSeriesCode: SeriesCode("K7QM") },
        { id: phone, documentSeriesCode: SeriesCode("3F8Z") },
      ])
    ).toEqual({ code: "K7QM", isNew: false })
  })

  test("of two devices that hold one code, the later one derives another and the earlier one keeps it", () => {
    const bothHoldOneCode = [
      { id: earlier, documentSeriesCode: sharedCode },
      { id: later, documentSeriesCode: sharedCode },
    ]

    const ofLater = seriesCodeToIssueWith(later, bothHoldOneCode)

    expect(ofLater.isNew).toBe(true)
    expect(ofLater.code).not.toBe(sharedCode)
    expect(seriesCodeToIssueWith(earlier, bothHoldOneCode)).toEqual({
      code: sharedCode,
      isNew: false,
    })
  })
})

describe("nextSerial", () => {
  test("starts a year at 1", () => {
    expect(nextSerial(null, null)).toBe(1)
  })

  test("goes one above the larger of the synced serial and the one kept on the device", () => {
    expect(nextSerial(41, 12)).toBe(42)
    expect(nextSerial(3, 310)).toBe(311)
    expect(nextSerial(null, 310)).toBe(311)
  })
})

describe("formatDocumentNumber", () => {
  test("reads as the series code, the year and a six-digit serial", () => {
    expect(
      formatDocumentNumber({
        seriesCode: SeriesCode("K7QM"),
        year: 2027,
        serial: 42,
      })
    ).toBe("K7QM-2027-000042")
  })
})

describe("createTaxDocumentId", () => {
  test("is one id per device, year and serial", () => {
    const first = createTaxDocumentId({ deviceId: till, year: 2027, serial: 1 })

    expect(createTaxDocumentId({ deviceId: till, year: 2027, serial: 1 })).toBe(
      first
    )
    expect(
      createTaxDocumentId({ deviceId: phone, year: 2027, serial: 1 })
    ).not.toBe(first)
    expect(
      createTaxDocumentId({ deviceId: till, year: 2028, serial: 1 })
    ).not.toBe(first)
    expect(
      createTaxDocumentId({ deviceId: till, year: 2027, serial: 2 })
    ).not.toBe(first)
  })
})
