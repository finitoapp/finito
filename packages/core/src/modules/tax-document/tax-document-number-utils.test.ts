import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { DeviceId } from "../device/device-types.ts"
import {
  createTaxDocumentId,
  formatDocumentNumber,
  nextSerial,
} from "./tax-document-number-utils.ts"

const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId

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
  test("reads as the year and a six-digit serial", () => {
    expect(formatDocumentNumber({ year: 2027, serial: 42 })).toBe("2027-000042")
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
