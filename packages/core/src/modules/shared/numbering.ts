import { z } from "zod"

import { PositiveInteger, PositiveIntegerSchema } from "./schema.ts"

export const nextSerial = (
  largestSyncedSerial: number | null,
  lastSerialKeptOnDevice: number | null
): PositiveInteger =>
  PositiveInteger(
    Math.max(largestSyncedSerial ?? 0, lastSerialKeptOnDevice ?? 0) + 1
  )

/**
 * A device's numbering code as a number: 1 reads A, 26 Z, 27 AA
 * (device/0001). At most four digits, so it fits the specific symbol after
 * the payment's date (payment/0039).
 */
export const NumberingCodeIndexSchema =
  PositiveIntegerSchema.max(9999).brand<"NumberingCodeIndex">()
export type NumberingCodeIndex = z.output<typeof NumberingCodeIndexSchema>
export const NumberingCodeIndex = NumberingCodeIndexSchema.decode

/**
 * The period a document series restarts in, as a canonical key independent
 * of how the number shows it: `2027`, `2027-12` or `2027-12-15`
 * (tax-document/0026).
 */
export const NumberingPeriodSchema = z
  .string()
  .regex(/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/u)
  .brand<"NumberingPeriod">()
export type NumberingPeriod = z.output<typeof NumberingPeriodSchema>
export const NumberingPeriod = NumberingPeriodSchema.decode

/**
 * The letters of a code index: 1 is A, 26 Z, 27 AA, 28 AB, 53 BA, 702 ZZ,
 * 703 AAA.
 */
export const codeLetter = (index: NumberingCodeIndex): string => {
  const letters = (rest: number): string =>
    rest === 0
      ? ""
      : `${letters(Math.floor((rest - 1) / 26))}${String.fromCharCode(
          65 + ((rest - 1) % 26)
        )}`
  return letters(index)
}
