import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type { DeviceId } from "../device/device-types.ts"
import { EetSequenceNumberSchema } from "../eet/eet-types.ts"
import {
  NumberingCodeIndex,
  NumberingPeriod,
  nextSerial,
} from "../shared/numbering.ts"
import { PositiveInteger } from "../shared/schema.ts"
import {
  createTaxDocumentId,
  defaultTaxDocumentNumberFormat,
  documentPeriod,
  formatDocumentNumber,
  issuedDocumentId,
  type TaxDocumentNumberFormat,
} from "./tax-document-number-utils.ts"

const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId
const codeA = NumberingCodeIndex(1)
const codeB = NumberingCodeIndex(2)

describe("nextSerial", () => {
  test("starts a series at 1", () => {
    expect(nextSerial(null, null)).toBe(1)
  })

  test("goes one above the larger of the synced serial and the one kept on the device", () => {
    expect(nextSerial(41, 12)).toBe(42)
    expect(nextSerial(3, 310)).toBe(311)
    expect(nextSerial(null, 310)).toBe(311)
  })
})

describe("documentPeriod", () => {
  // 2027-12-31 23:30 in Prague, already 2028 nowhere else in this test.
  const issuedAt = new Date("2027-12-31T23:30:00+01:00")
  test("is the Prague year, month or day the format restarts in", () => {
    const period = (reset: TaxDocumentNumberFormat["reset"]) =>
      documentPeriod(issuedAt, { ...defaultTaxDocumentNumberFormat, reset })
    expect(period("yearly")).toBe("2027")
    expect(period("monthly")).toBe("2027-12")
    expect(period("daily")).toBe("2027-12-31")
  })
})

describe("formatDocumentNumber", () => {
  const number = (period: string, codeIndex = codeA, serial = 42) => ({
    period: NumberingPeriod(period),
    codeIndex,
    serial,
  })
  const digits = (serialNumberDigits: number) => ({
    serialNumberDigits: PositiveInteger(serialNumberDigits),
    yearFormat: "default" as const,
  })

  test("reads as the year, the code and a six-digit serial by default", () => {
    expect(
      formatDocumentNumber(number("2027"), defaultTaxDocumentNumberFormat)
    ).toBe("2027-A-000042")
  })

  test.each([
    ["2027", "default", 6, "2027-A-000042"],
    ["2027", "short", 4, "27-A-0042"],
    ["2027-12", "default", 6, "202712-A-000042"],
    ["2027-12", "short", 6, "2712-A-000042"],
    ["2027-12-15", "default", 6, "20271215-A-000042"],
    ["2027-12-15", "short", 3, "271215-A-042"],
  ] as const)(
    "renders the period %s with a %s year and %i digits as %s",
    (period, yearFormat, serialNumberDigits, expected) => {
      expect(
        formatDocumentNumber(number(period), {
          serialNumberDigits: PositiveInteger(serialNumberDigits),
          yearFormat,
        })
      ).toBe(expected)
    }
  )

  test("names the code and never cuts a serial wider than its digits", () => {
    expect(formatDocumentNumber(number("2027", codeB, 12_345), digits(4))).toBe(
      "2027-B-12345"
    )
    expect(
      formatDocumentNumber(number("2027", NumberingCodeIndex(27), 7), digits(2))
    ).toBe("2027-AA-07")
  })
})

describe("formatDocumentNumber as EET's pořadové číslo", () => {
  test("the longest number the format allows fits EET's 25 characters", () => {
    // A daily series in the full year, the widest serial and the largest
    // code a device takes (device/0001): EET is sent it as is (eet/0022).
    const longest = formatDocumentNumber(
      {
        period: NumberingPeriod("2027-12-15"),
        codeIndex: NumberingCodeIndex(9999),
        serial: 999_999_999_999,
      },
      { serialNumberDigits: PositiveInteger(12), yearFormat: "default" }
    )

    expect(longest).toBe("20271215-NTO-999999999999")
    expect(EetSequenceNumberSchema.safeParse(longest).success).toBe(true)
  })
})

describe("createTaxDocumentId", () => {
  test("is one id per device, code, period and serial", () => {
    const id = (
      deviceId: DeviceId,
      codeIndex: NumberingCodeIndex,
      period: string,
      serial: number
    ) =>
      createTaxDocumentId({
        deviceId,
        codeIndex,
        period: NumberingPeriod(period),
        serial,
      })
    const first = id(till, codeA, "2027-01", 1)

    expect(id(till, codeA, "2027-01", 1)).toBe(first)
    expect(
      new Set([
        first,
        id(phone, codeA, "2027-01", 1),
        id(till, codeB, "2027-01", 1),
        id(till, codeA, "2027-02", 1),
        id(till, codeA, "2027", 1),
        id(till, codeA, "2027-01", 2),
      ]).size
    ).toBe(6)
  })
})

describe("issuedDocumentId", () => {
  test("is one id per issuing device and reservation, so two devices issuing under one reservation write two rows", () => {
    const reservation = createTaxDocumentId({
      deviceId: till,
      codeIndex: codeA,
      period: NumberingPeriod("2027"),
      serial: 1,
    })
    const other = createTaxDocumentId({
      deviceId: till,
      codeIndex: codeA,
      period: NumberingPeriod("2027"),
      serial: 2,
    })
    const tills = issuedDocumentId({
      deviceId: till,
      reservationId: reservation,
    })

    expect(
      issuedDocumentId({ deviceId: till, reservationId: reservation })
    ).toBe(tills)
    expect(
      new Set([
        tills,
        reservation,
        issuedDocumentId({ deviceId: phone, reservationId: reservation }),
        issuedDocumentId({ deviceId: till, reservationId: other }),
      ]).size
    ).toBe(4)
  })
})
