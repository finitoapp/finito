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
  // `originalDocumentId` too, so a payment's original documents are found
  // in the index alone (`twiceDocumentedPaymentsQuery`).
  create("taxDocument_paymentId_originalDocumentId")
    .on("taxDocument")
    .columns(["paymentId", "originalDocumentId"]),
  create("taxDocument_year_serial")
    .on("taxDocument")
    .columns(["year", "serial"]),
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
  // The issuing job's trigger reads the latest change (tax-document/0008).
  create("taxDocumentInput_updatedAt")
    .on("taxDocumentInput")
    .column("updatedAt"),
]) satisfies IndexesConfig
