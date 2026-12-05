import type { IndexesConfig } from "@evolu/common/local-first"
import { z } from "zod"

import { DeviceId } from "../device/device-types.ts"
import { PaymentId } from "../payment/payment-types.ts"
import { RefundId } from "../refund/refund-types.ts"
import { type InferTable, PositiveIntegerSchema } from "../shared/schema.ts"
import { TaxDocumentId, TaxDocumentInputId } from "./tax-document-types.ts"

export const taxDocument = {
  id: TaxDocumentId,
  paymentId: PaymentId,
  deviceId: DeviceId,
  year: PositiveIntegerSchema,
  serial: PositiveIntegerSchema,
  contentJson: z.string(),
  refundId: RefundId.nullable(),
  originalDocumentId: TaxDocumentId.nullable(),
  replacedDocumentId: TaxDocumentId.nullable(),
} as const

export type TaxDocumentRow = InferTable<typeof taxDocument>

export const taxDocumentInput = {
  id: TaxDocumentInputId,
  paymentId: PaymentId,
  contentJson: z.string(),
} as const

export const taxDocumentIndexes = ((create) => [
  create("taxDocument_paymentId").on("taxDocument").column("paymentId"),
  create("taxDocument_deviceId_year_serial")
    .on("taxDocument")
    .columns(["deviceId", "year", "serial"]),
  create("taxDocument_refundId").on("taxDocument").column("refundId"),
  create("taxDocument_originalDocumentId")
    .on("taxDocument")
    .column("originalDocumentId"),
  create("taxDocument_replacedDocumentId")
    .on("taxDocument")
    .column("replacedDocumentId"),
  create("taxDocumentInput_paymentId")
    .on("taxDocumentInput")
    .column("paymentId"),
]) satisfies IndexesConfig
