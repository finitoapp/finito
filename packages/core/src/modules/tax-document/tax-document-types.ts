import { id } from "@evolu/common"
import { z } from "zod"

import { standardSchemaToZod } from "../../zod-utils.ts"
import { type DeviceId, DeviceIdRaw } from "../device/device-types.ts"
import { PostalAddressSchema } from "../shared/postal-address.ts"
import { TimestampMsSchema } from "../shared/schema.ts"
import { type TaxRateId, TaxRateIdRaw } from "../tax-rate/tax-rate-types.ts"

export const TaxDocumentIdRaw = id("TaxDocument")
export const TaxDocumentId = standardSchemaToZod(TaxDocumentIdRaw)
export type TaxDocumentId = typeof TaxDocumentIdRaw.Output

export const TaxDocumentNumberSeriesIdRaw = id("TaxDocumentNumberSeries")
export const TaxDocumentNumberSeriesId = standardSchemaToZod(
  TaxDocumentNumberSeriesIdRaw
)
export type TaxDocumentNumberSeriesId =
  typeof TaxDocumentNumberSeriesIdRaw.Output

export const TaxDocumentInputIdRaw = id("TaxDocumentInput")
export const TaxDocumentInputId = standardSchemaToZod(TaxDocumentInputIdRaw)
export type TaxDocumentInputId = typeof TaxDocumentInputIdRaw.Output

const SaleDocumentKindSchema = z.enum([
  "simplifiedTaxDocument",
  "receipt",
  "fullTaxDocument",
  "receiptWithoutBuyer",
])
export type SaleDocumentKind = z.output<typeof SaleDocumentKindSchema>

const CorrectiveDocumentKindSchema = z.enum([
  "correctiveTaxDocument",
  "refundReceipt",
])
export type CorrectiveDocumentKind = z.output<
  typeof CorrectiveDocumentKindSchema
>

export type TaxDocumentKind = SaleDocumentKind | CorrectiveDocumentKind

const CorrectionReasonSchema = z.enum(["refund", "duplicate"])
export type CorrectionReason = z.output<typeof CorrectionReasonSchema>

const DocumentRefundMethodSchema = z.enum(["cash", "card", "qerko", "other"])
export type DocumentRefundMethod = z.output<typeof DocumentRefundMethodSchema>

export const DocumentPaymentMethodSchema = z.enum([
  "cash",
  "card",
  "transfer",
  "qerko",
  "bitcoin",
])
export type DocumentPaymentMethod = z.output<typeof DocumentPaymentMethodSchema>

const MinorUnitsSchema = z.number().int()

const DocumentSellerSchema = z.object({
  publicName: z.string().nullable(),
  legalName: z.string(),
  legalNameAddition: z.string().nullable(),
  /** The registered office (sídlo). */
  address: PostalAddressSchema,
  /** The premises, where they differ from the registered office. */
  establishmentAddress: PostalAddressSchema.nullable(),
  registrationNumber: z.string(),
  vatNumber: z.string().nullable(),
  registerEntry: z.string(),
})
export type DocumentSeller = z.output<typeof DocumentSellerSchema>

export const DocumentBuyerSchema = z.object({
  name: z.string().min(1),
  /** The registered office, typed on one row. */
  address: z.string().min(1),
  vatNumber: z.string().min(1).nullable(),
  /**
   * The IČO staff entered, which the document prints (tax-document/0035).
   * Absent when none was entered, and on every buyer given before it was
   * kept.
   */
  registrationNumber: z.string().min(1).optional(),
})
export type DocumentBuyer = z.output<typeof DocumentBuyerSchema>

const DocumentLineSchema = z.object({
  itemId: z.string().nullable(),
  catalogItemId: z.string().nullable(),
  name: z.string(),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  unitAmount: MinorUnitsSchema,
  unitAmountWithoutVat: MinorUnitsSchema.optional(),
  amount: MinorUnitsSchema,
  discount: MinorUnitsSchema.nonpositive(),
  partOf: MinorUnitsSchema.positive().optional(),
  ratePercentage: z.number().int().nonnegative().nullable(),
  rateName: z.string().nullable(),
})
export type DocumentLine = z.output<typeof DocumentLineSchema>

const DocumentTipLineSchema = z.object({
  itemId: z.string(),
  quantity: z.number().positive(),
  amount: MinorUnitsSchema,
})
export type DocumentTipLine = z.output<typeof DocumentTipLineSchema>

const DocumentRecapRowSchema = z.object({
  ratePercentage: z.number().int().nonnegative(),
  rateName: z.string(),
  base: MinorUnitsSchema,
  tax: MinorUnitsSchema,
  total: MinorUnitsSchema,
})
export type DocumentRecapRow = z.output<typeof DocumentRecapRowSchema>

/**
 * The merchant's text at the end of the document, as the account held it at
 * issue (tax-document/0025). Absent when there was none, as on every
 * document issued before it existed.
 */
const DocumentFooterTextSchema = z.string().optional()

const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u)
const ClockTimeSchema = z.string().regex(/^\d{2}:\d{2}$/u)

const SaleDocumentContentSchema = z.object({
  kind: SaleDocumentKindSchema,
  number: z.string(),
  replacedNumber: z.string().optional(),
  issuedOn: DaySchema,
  issuedAtTime: ClockTimeSchema,
  suppliedOn: DaySchema.nullable(),
  currency: z.literal("CZK"),
  seller: DocumentSellerSchema,
  buyer: DocumentBuyerSchema.optional(),
  lines: z.array(DocumentLineSchema),
  tipLines: z.array(DocumentTipLineSchema),
  recap: z.array(DocumentRecapRowSchema),
  goodsTotal: MinorUnitsSchema,
  rounding: MinorUnitsSchema,
  tip: MinorUnitsSchema.nonnegative(),
  overpayment: MinorUnitsSchema.nonnegative(),
  paid: MinorUnitsSchema.nonnegative(),
  paymentMethod: DocumentPaymentMethodSchema,
  settlement: z.object({
    accountTransactionId: z.string(),
    coveredTransactionIds: z.array(z.string()),
  }),
  footer: DocumentFooterTextSchema,
})
export type SaleDocumentContent = z.output<typeof SaleDocumentContentSchema>

const CorrectiveLineSchema = DocumentLineSchema.extend({
  quantity: z.number().negative(),
  amount: MinorUnitsSchema.nonpositive(),
  discount: MinorUnitsSchema.nonnegative(),
})

const CorrectiveDocumentContentSchema = z.object({
  kind: CorrectiveDocumentKindSchema,
  number: z.string(),
  originalNumber: z.string(),
  issuedOn: DaySchema,
  issuedAtTime: ClockTimeSchema,
  correctedOn: DaySchema,
  reason: CorrectionReasonSchema,
  currency: z.literal("CZK"),
  seller: DocumentSellerSchema,
  buyer: DocumentBuyerSchema.optional(),
  corrects: z.enum(["lines", "partOfPayment", "linesAndPartOfPayment"]),
  lines: z.array(CorrectiveLineSchema),
  recap: z.array(DocumentRecapRowSchema),
  total: MinorUnitsSchema.negative(),
  refundMethod: DocumentRefundMethodSchema.nullable(),
  /**
   * A cancel of a surplus document takes back the whole of it
   * (tax-document/0034): its day of supply, and its rounding, tip and money
   * above the goods, negated. Absent on a refund's correction and on every
   * cancel issued before it existed.
   */
  cancelledDocument: z
    .object({
      suppliedOn: DaySchema,
      rounding: MinorUnitsSchema,
      tip: MinorUnitsSchema.nonpositive(),
      overpayment: MinorUnitsSchema.nonpositive(),
    })
    .optional(),
  footer: DocumentFooterTextSchema,
})
export type CorrectiveDocumentContent = z.output<
  typeof CorrectiveDocumentContentSchema
>

export const TaxDocumentContentSchema = z.discriminatedUnion("kind", [
  SaleDocumentContentSchema,
  CorrectiveDocumentContentSchema,
])
export type TaxDocumentContent = z.output<typeof TaxDocumentContentSchema>

export type SaleDocumentDraft = Omit<
  SaleDocumentContent,
  "number" | "issuedOn" | "issuedAtTime" | "suppliedOn" | "footer"
>

export type CorrectiveDocumentDraft = Omit<
  CorrectiveDocumentContent,
  "number" | "issuedOn" | "issuedAtTime" | "footer"
>

const GivenLineRateSchema = z.object({
  itemId: z.string().nullable(),
  taxRateId: z.custom<TaxRateId>((value) => TaxRateIdRaw.is(value)),
})
export type GivenLineRate = z.output<typeof GivenLineRateSchema>

const GivenBuyerSchema = z.union([
  DocumentBuyerSchema.loose(),
  z.literal("none"),
])
export type GivenBuyer = z.output<typeof GivenBuyerSchema>

const NamedPiecesSchema = z.looseObject({
  by: z.literal("pieces"),
  itemId: z.string().nullable(),
  quantity: z.number().positive(),
  amount: MinorUnitsSchema,
  discount: MinorUnitsSchema.nonpositive(),
})

const NamedAmountSchema = z.looseObject({
  by: z.literal("amount"),
  itemId: z.string().nullable(),
  amount: MinorUnitsSchema.positive(),
})

const NamedItemSchema = z.discriminatedUnion("by", [
  NamedPiecesSchema,
  NamedAmountSchema,
])
export type NamedItem = z.output<typeof NamedItemSchema>

export type ItemChoice =
  | Pick<z.output<typeof NamedPiecesSchema>, "by" | "itemId" | "quantity">
  | Pick<z.output<typeof NamedAmountSchema>, "by" | "itemId" | "amount">

const AnswerSchema = z.enum(["yes", "no"])

export const TaxDocumentInputSchema = z.looseObject({
  deviceId: z.custom<DeviceId>((value) => DeviceIdRaw.is(value)),
  givenAt: TimestampMsSchema.optional(),
  /** Staff's answer whether the payment gets a document (tax-document/0028). */
  issue: AnswerSchema.optional(),
  /** Staff's answer whether its document is reported to EET. */
  eet: AnswerSchema.optional(),
  /**
   * When `eet` was answered by itself, for a payment that got a document
   * anyway: such an answer keeps `deviceId` and `givenAt` (tax-document/0028).
   */
  eetGivenAt: TimestampMsSchema.optional(),
  lineRates: z.array(GivenLineRateSchema),
  buyer: GivenBuyerSchema.optional(),
  namedItems: z.array(NamedItemSchema).optional(),
})
export type TaxDocumentInput = z.output<typeof TaxDocumentInputSchema>
