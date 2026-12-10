import { tz } from "@date-fns/tz"
import { format } from "date-fns"

import { minorUnitsToFixedDecimalString } from "./money.ts"
import { type Currency, Integer } from "./schema.ts"

export type CsvValue = string | number | null

/** A table's columns: each one's header and how a row gives its value. */
export type CsvColumns<Row> = ReadonlyArray<
  readonly [string, (row: Row) => CsvValue]
>

/** RFC 4180 quoting, with `;` as the separator. */
const toCsvField = (value: CsvValue): string => {
  const text = value === null ? "" : String(value)
  return /[;"\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * A table as CSV for Czech Excel: a header row, `;`-separated, CRLF line
 * ends, a UTF-8 byte order mark.
 */
export const formatCsv = <Row>(
  columns: CsvColumns<Row>,
  rows: ReadonlyArray<Row>
): string => {
  const lines = [
    columns.map(([header]) => toCsvField(header)),
    ...rows.map((row) => columns.map(([, value]) => toCsvField(value(row)))),
  ]
  return `﻿${lines.map((line) => `${line.join(";")}\r\n`).join("")}`
}

/**
 * Minor units in the currency's own units for a spreadsheet that sums them:
 * every fraction digit the currency has, a decimal comma and no grouping
 * (`-1234,50`).
 */
export const csvAmount = (minorUnits: number, currency: Currency): string =>
  minorUnitsToFixedDecimalString({
    value: Integer(minorUnits),
    currency,
  }).replace(".", ",")

/** A decimal number, such as an exchange rate, with a decimal comma. */
export const csvDecimal = (value: number): string =>
  String(value).replace(".", ",")

const pragueTimeZone = tz("Europe/Prague")

/** The Prague day of a moment, `yyyy-MM-dd`. */
export const csvDay = (moment: number | Date): string =>
  format(moment, "yyyy-MM-dd", { in: pragueTimeZone })

/** The Prague time of a moment, `yyyy-MM-dd HH:mm:ss`. */
export const csvTime = (moment: number | Date): string =>
  format(moment, "yyyy-MM-dd HH:mm:ss", { in: pragueTimeZone })
