import { codeLetter, type NumberingCodeIndex } from "../shared/numbering.ts"
import type { DateString } from "../shared/schema.ts"

/** `2026-12-15` as `261215`, how a payment number and its specific symbol write the day. */
export const shortDate = (date: DateString): string =>
  `${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}`

interface PaymentNumberFields {
  readonly date: DateString | null
  readonly codeIndex: NumberingCodeIndex | null
  readonly serialNumber: number | null
}

/**
 * A payment's number as staff reads it: the day it was numbered (`YYMMDD`),
 * the device's code and the day's serial, `261215-A-17` (payment/0039).
 * The serial restarts each day per code, so the date is what tells two
 * `A-17` apart. A payment numbered under no code drops the code, and a row
 * from before numbers carried a date shows its serial alone.
 */
export function formatPaymentNumber(
  row: PaymentNumberFields & { readonly serialNumber: number }
): string
export function formatPaymentNumber(row: PaymentNumberFields): string | null
export function formatPaymentNumber({
  date,
  codeIndex,
  serialNumber,
}: PaymentNumberFields): string | null {
  if (serialNumber === null) return null
  return [
    date === null ? null : shortDate(date),
    codeIndex === null ? null : codeLetter(codeIndex),
    String(serialNumber),
  ]
    .filter((part) => part !== null)
    .join("-")
}
