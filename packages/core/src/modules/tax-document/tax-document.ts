import type { IndexesConfig } from "@evolu/common/local-first"
import { z } from "zod"

import { DeviceId } from "../device/device-types.ts"
import { PaymentId } from "../payment/payment-types.ts"
import { RefundId } from "../refund/refund-types.ts"
import {
  NumberingCodeIndexSchema,
  NumberingPeriodSchema,
} from "../shared/numbering.ts"
import {
  type InferTable,
  NonEmptyString255Schema,
  PositiveIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  TaxDocumentId,
  TaxDocumentInputId,
  TaxDocumentNumberSeriesId,
} from "./tax-document-types.ts"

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
  /**
   * The series the serial was taken in (tax-document/0026): the issuing
   * device's numbering code and the period its format restarts in. Null on
   * documents numbered before codes, which numbered by `year`.
   */
  codeIndex: NumberingCodeIndexSchema,
  period: NumberingPeriodSchema,
} as const

export type TaxDocumentRow = InferTable<typeof taxDocument>

/**
 * The account's one document number format (tax-document/0026), under a
 * fixed id. An unset column uses its default until that control is edited.
 */
export const taxDocumentNumberSeries = {
  id: TaxDocumentNumberSeriesId,
  serialNumberDigits: PositiveIntegerSchema.max(12).nullable(),
  yearFormat: z.enum(["default", "short"]).nullable(),
  reset: z.enum(["yearly", "monthly", "daily"]).nullable(),
} as const

export type TaxDocumentNumberSeriesRow = InferTable<
  typeof taxDocumentNumberSeries
>

/**
 * A document's number, taken when the decision to issue it is known and its
 * payment counts as paid (tax-document/0031), before its content is
 * complete. The document is issued later under the same id and number; EET
 * reports the number as the sale's or the reversal's pořadové číslo
 * (eet/0022). `refundId` is null for a sale's document. Written only by
 * `tax-document-actions.ts`.
 */
export const taxDocumentReservation = {
  id: TaxDocumentId,
  paymentId: PaymentId,
  refundId: RefundId.nullable(),
  /** The device whose series the number is in. */
  deviceId: DeviceId,
  codeIndex: NumberingCodeIndexSchema,
  period: NumberingPeriodSchema,
  serial: PositiveIntegerSchema,
  /** Formatted at the reservation, so a later format change keeps it. */
  number: NonEmptyString255Schema,
  reservedAt: TimestampMsSchema,
} as const

export type TaxDocumentReservationRow = InferTable<
  typeof taxDocumentReservation
>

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
  // The accountant export narrows by year (`exportDocumentsQuery`), and
  // documents from before codes numbered by it.
  create("taxDocument_year_serial")
    .on("taxDocument")
    .columns(["year", "serial"]),
  // The largest serial of a series is read from the index alone
  // (tax-document/0026).
  create("taxDocument_codeIndex_period_serial")
    .on("taxDocument")
    .columns(["codeIndex", "period", "serial"]),
  // `originalDocumentId` too, so the cancelling documents (no refund, an
  // original) are a seek, not a walk of every original (tax-document/0024).
  create("taxDocument_refundId_originalDocumentId")
    .on("taxDocument")
    .columns(["refundId", "originalDocumentId"]),
  create("taxDocument_originalDocumentId")
    .on("taxDocument")
    .column("originalDocumentId"),
  // `isDeleted` too, so the replaced documents are read from the index alone
  // (tax-document/0024); without it SQLite walks the table instead.
  create("taxDocument_replacedDocumentId_isDeleted")
    .on("taxDocument")
    .columns(["replacedDocumentId", "isDeleted"]),
  // Activity's Documents tab lists them newest first (navigation/0020).
  create("taxDocument_createdAt").on("taxDocument").column("createdAt"),
  create("taxDocumentReservation_paymentId_refundId")
    .on("taxDocumentReservation")
    .columns(["paymentId", "refundId"]),
  create("taxDocumentReservation_refundId")
    .on("taxDocumentReservation")
    .column("refundId"),
  // A series' largest serial counts its reservations too (tax-document/0031).
  create("taxDocumentReservation_codeIndex_period_serial")
    .on("taxDocumentReservation")
    .columns(["codeIndex", "period", "serial"]),
  // EET's creation trigger reads the latest reservation (eet/0022), a seek
  // that does not grow with the history as a count would.
  create("taxDocumentReservation_createdAt")
    .on("taxDocumentReservation")
    .column("createdAt"),
  create("taxDocumentInput_paymentId")
    .on("taxDocumentInput")
    .column("paymentId"),
  // The issuing job's trigger reads the latest change (tax-document/0008).
  create("taxDocumentInput_updatedAt")
    .on("taxDocumentInput")
    .column("updatedAt"),
]) satisfies IndexesConfig
