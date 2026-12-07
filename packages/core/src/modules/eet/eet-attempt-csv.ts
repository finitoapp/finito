import type { SqliteBoolean } from "@evolu/common"
import { format } from "date-fns"

import type { TimestampMs } from "../shared/schema.ts"

/**
 * One row of the EET log as `eetAttemptsExportQuery` reads it, for
 * `formatEetAttemptsCsv`.
 */
export interface EetAttemptCsvRow {
  readonly kind: string
  readonly outcome: string | null
  readonly unanswered: SqliteBoolean | null
  readonly startedAt: number
  readonly finishedAt: number | null
  readonly paymentSerialNumber: number | null
  readonly paymentId: string | null
  readonly refundId: string | null
  readonly deviceId: string
  readonly deviceName: string | null
  readonly environment: string
  readonly firstSubmission: SqliteBoolean
  readonly totalAmount: string | null
  readonly currency: string
  readonly saleAt: string | null
  readonly eic: string | null
  readonly establishmentId: string | null
  readonly cashRegisterId: string | null
  readonly sequenceNumber: string | null
  readonly messageUuid: string | null
  readonly pok: string | null
  readonly receivedAt: string | null
  readonly isTest: SqliteBoolean | null
  readonly errorType: string | null
  readonly errorCode: number | null
  readonly errorMessage: string | null
  readonly warningsJson: string | null
  readonly requestXml: string | null
  readonly responseXml: string | null
}

type CsvValue = string | number | null

const toIso = (timestamp: number | null): string | null =>
  timestamp === null ? null : new Date(timestamp).toISOString()

const toBoolean = (value: SqliteBoolean | null): string | null =>
  value === null ? null : String(value === 1)

/**
 * The columns, named for a tax office and a spreadsheet rather than for a
 * language: EET's own attribute names where it has one, stable technical ones
 * otherwise.
 */
const columns: ReadonlyArray<
  readonly [string, (row: EetAttemptCsvRow) => CsvValue]
> = [
  ["sent_at", (row) => toIso(row.startedAt)],
  ["finished_at", (row) => toIso(row.finishedAt)],
  [
    "duration_ms",
    (row) => (row.finishedAt === null ? null : row.finishedAt - row.startedAt),
  ],
  ["kind", (row) => row.kind],
  ["outcome", (row) => row.outcome],
  ["unanswered", (row) => toBoolean(row.unanswered)],
  ["payment_number", (row) => row.paymentSerialNumber],
  ["payment_id", (row) => row.paymentId],
  ["refund_id", (row) => row.refundId],
  ["device", (row) => row.deviceName ?? row.deviceId],
  ["environment", (row) => row.environment],
  ["prvni_zaslani", (row) => toBoolean(row.firstSubmission)],
  ["celk_trzba", (row) => row.totalAmount],
  ["currency", (row) => row.currency],
  ["dat_trzby", (row) => row.saleAt],
  ["eic_popl", (row) => row.eic],
  ["id_jednotky", (row) => row.establishmentId],
  ["id_pokl", (row) => row.cashRegisterId],
  ["porad_cis", (row) => row.sequenceNumber],
  ["uuid_zpravy", (row) => row.messageUuid],
  ["pok", (row) => row.pok],
  ["dat_prij", (row) => row.receivedAt],
  ["test", (row) => toBoolean(row.isTest)],
  ["error_type", (row) => row.errorType],
  ["error_code", (row) => row.errorCode],
  ["error_message", (row) => row.errorMessage],
  ["warnings", (row) => row.warningsJson],
]

const xmlColumns: typeof columns = [
  ["request_xml", (row) => row.requestXml],
  ["response_xml", (row) => row.responseXml],
]

/** RFC 4180 quoting, with `;` as the separator. */
const toCsvField = (value: CsvValue): string => {
  const text = value === null ? "" : String(value)
  return /[;"\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * The EET log as CSV for Czech Excel: `;`-separated, CRLF line ends, a UTF-8
 * byte order mark, every value as stored (`celk_trzba` as sent, times in
 * ISO 8601). The request and response XML only `withXml`.
 */
export const formatEetAttemptsCsv = (
  rows: ReadonlyArray<EetAttemptCsvRow>,
  { withXml }: { readonly withXml: boolean }
): string => {
  const selected = withXml ? [...columns, ...xmlColumns] : columns
  const lines = [
    selected.map(([header]) => header),
    ...rows.map((row) => selected.map(([, value]) => toCsvField(value(row)))),
  ]
  return `﻿${lines.map((line) => `${line.join(";")}\r\n`).join("")}`
}

/** `eet-2026-12-01_2026-12-31.csv`: the first and the last day of `[from, to)`. */
export const eetAttemptsCsvFileName = ({
  from,
  to,
}: {
  readonly from: TimestampMs
  readonly to: TimestampMs
}): string =>
  `eet-${format(from, "yyyy-MM-dd")}_${format(to - 1, "yyyy-MM-dd")}.csv`
