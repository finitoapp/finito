import type { IndexesConfig } from "@evolu/common/local-first"

import { PaymentId } from "../payment/payment-types.ts"
import { NumberingCodeIndexSchema } from "../shared/numbering.ts"
import {
  DateStringSchema,
  type InferTable,
  NonNegativeIntegerSchema,
} from "../shared/schema.ts"

/**
 * A payment's number: a serial from 1 each day under the numbering code of
 * the device that created it (payment/0039). `codeIndex` is null for a
 * payment created without a device (the CLI) and on payments numbered
 * before codes.
 */
export const paymentNumber = {
  id: PaymentId,
  serialNumber: NonNegativeIntegerSchema,
  date: DateStringSchema.nullable(),
  codeIndex: NumberingCodeIndexSchema.nullable(),
} as const

export type PaymentNumberRow = InferTable<typeof paymentNumber>

export const paymentNumberIndexes = ((create) => [
  // The largest serial of a code and day is read from the index alone.
  create("paymentNumber_codeIndex_date_serialNumber")
    .on("paymentNumber")
    .columns(["codeIndex", "date", "serialNumber"]),
]) satisfies IndexesConfig
