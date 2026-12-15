import { shortDate } from "../payment-number/payment-number-utils.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  type DateString,
  SpecificSymbol,
  VariableSymbol,
} from "../shared/schema.ts"

/**
 * The two symbols a payer quotes on a bank transfer, derived from the
 * payment's own number (payment/0039): the variable symbol is its serial of
 * the day, the specific symbol its date as `YYMMDD` followed by the numbering
 * code's four-digit index, for example `2612150002` for B on 2026-12-15.
 * A codeless payment keeps the date alone.
 *
 * One call site each, and named anyway — these are the format
 * `ibanReconciliationCandidateByAccountTransactionIdQuery` matches an incoming
 * transaction against, so they are a contract with the bank rather than
 * expression noise.
 */
export const createVariableSymbolFromSerialNumber = (
  serialNumber: number
): VariableSymbol => VariableSymbol(String(serialNumber))

export const createSpecificSymbol = (
  date: DateString,
  codeIndex: NumberingCodeIndex | null
): SpecificSymbol =>
  SpecificSymbol(
    `${shortDate(date)}${codeIndex === null ? "" : String(codeIndex).padStart(4, "0")}`
  )
