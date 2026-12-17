import { createIdFromString } from "@evolu/common"

import type { DeviceId } from "../device/device-types.ts"
import {
  codeLetter,
  type NumberingCodeIndex,
  NumberingPeriod,
} from "../shared/numbering.ts"
import { PositiveInteger } from "../shared/schema.ts"
import type { TaxDocumentNumberSeriesRow } from "./tax-document.ts"
import { pragueDay } from "./tax-document-content-utils.ts"
import type { TaxDocumentId } from "./tax-document-types.ts"

/** The format of document numbers: the series row without its id. */
export type TaxDocumentNumberFormat = {
  readonly [K in Exclude<keyof TaxDocumentNumberSeriesRow, "id">]: NonNullable<
    TaxDocumentNumberSeriesRow[K]
  >
}

export const taxDocumentNumberSeriesId =
  createIdFromString<"TaxDocumentNumberSeries">(
    "payky-tax-document-number-series"
  )

/**
 * The format before the merchant sets one (tax-document/0026): six digits
 * after the full year, a series a year, `2027-A-000042`.
 */
export const defaultTaxDocumentNumberFormat: TaxDocumentNumberFormat = {
  serialNumberDigits: PositiveInteger(6),
  yearFormat: "default",
  reset: "yearly",
}

export type DocumentReset = TaxDocumentNumberFormat["reset"]

const periodLength = { yearly: 4, monthly: 7, daily: 10 } as const

export const documentPeriod = (
  issuedAt: Date,
  { reset }: TaxDocumentNumberFormat
): NumberingPeriod =>
  NumberingPeriod(pragueDay(issuedAt).slice(0, periodLength[reset]))

/**
 * A document's number (tax-document/0026): every part of its period without
 * separators, the year short when the format says so, then the code and the
 * serial at the format's width: `2027-A-000042`, `27-B-0042`,
 * `202712-A-000042`, `20271215-A-000042`. The date leads, so a year's
 * documents of all devices sort together as text.
 */
export const formatDocumentNumber = (
  number: {
    readonly period: NumberingPeriod
    readonly codeIndex: NumberingCodeIndex
    readonly serial: number
  },
  format: Pick<TaxDocumentNumberFormat, "serialNumberDigits" | "yearFormat">
): string => {
  const [year = "", ...rest] = number.period.split("-")
  const date = `${format.yearFormat === "short" ? year.slice(2) : year}${rest.join("")}`
  const serial = String(number.serial).padStart(format.serialNumberDigits, "0")
  return `${date}-${codeLetter(number.codeIndex)}-${serial}`
}

/**
 * One row per device, code, period and serial: with a monthly or a daily
 * series, a device's year and serial would repeat within a year and one
 * document would overwrite another.
 */
export const createTaxDocumentId = (document: {
  readonly deviceId: DeviceId
  readonly codeIndex: NumberingCodeIndex
  readonly period: NumberingPeriod
  readonly serial: number
}): TaxDocumentId =>
  createIdFromString<"TaxDocument">(
    `taxDocument:${document.deviceId}:${document.codeIndex}:${document.period}:${document.serial}`
  )

/**
 * A document's id (tax-document/0032): the device that issues it and the
 * reservation it is issued under, so two devices that each issue one
 * payment's document under one reservation, cut off from each other, write
 * two rows with one number, and last write wins erases neither.
 */
export const issuedDocumentId = ({
  deviceId,
  reservationId,
}: {
  readonly deviceId: DeviceId
  readonly reservationId: TaxDocumentId
}): TaxDocumentId =>
  createIdFromString<"TaxDocument">(`taxDocument:${deviceId}:${reservationId}`)
