import { id } from "@evolu/common"
import { z } from "zod"

import { standardSchemaToZod } from "../../zod-utils.ts"
import { AccountTransactionKindSchema } from "../account-transaction/account-transaction-types.ts"
import { EetTipOwnerSchema } from "../eet/eet-types.ts"
import { FiatCurrencySchema } from "../shared/schema.ts"

export const ClosingIdRaw = id("Closing")
export const ClosingId = standardSchemaToZod(ClosingIdRaw)
export type ClosingId = typeof ClosingIdRaw.Output

export const ClosingEntryIdRaw = id("ClosingEntry")
export const ClosingEntryId = standardSchemaToZod(ClosingEntryIdRaw)
export type ClosingEntryId = typeof ClosingEntryIdRaw.Output

export const ClosingSettingsIdRaw = id("ClosingSettings")
export const ClosingSettingsId = standardSchemaToZod(ClosingSettingsIdRaw)
export type ClosingSettingsId = typeof ClosingSettingsIdRaw.Output

/**
 * An `opening` says where closings start, one per device's first press,
 * the earliest standing (closing/0003); every other row is a `closing`
 * staff pressed.
 */
export const ClosingKindSchema = z.enum(["opening", "closing"])
export type ClosingKind = z.output<typeof ClosingKindSchema>

/** What a closing entry froze (closing/0002). */
export const MovementKindSchema = z.enum([
  "sale",
  "refund",
  "extraMoney",
  "correction",
])
export type MovementKind = z.output<typeof MovementKindSchema>

/** Whose the bitcoin received is (closing/0006); `null` in the row reads as the business's. */
export const BitcoinOwnerSchema = z.enum(["business", "owner"])
export type BitcoinOwner = z.output<typeof BitcoinOwnerSchema>

/**
 * How money moved: the kind of a claimed account transaction, or a refund's
 * method, whose `outside` is money given back outside the app.
 */
export const ClosingMethodSchema = z.enum([
  ...AccountTransactionKindSchema.options,
  "outside",
])
export type ClosingMethod = z.output<typeof ClosingMethodSchema>

/**
 * Why an unclosed movement stays out of the press: its document waits
 * (closing/0004) or staff's answer whether it gets one (closing/0011), or money came for a payment that made no sale, which staff
 * resolve on the payment (closing/0010).
 */
export const HeldBackReasonSchema = z.enum([
  "documentWaits",
  "documentUndecided",
  "twoDocuments",
  "correctionWaits",
  "underpaid",
  "canceledWithMoney",
])
export type HeldBackReason = z.output<typeof HeldBackReasonSchema>

const MinorUnitsSchema = z.number().int()
const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u)

/**
 * One rate of a movement's goods. A `null` rate holds the goods no rate
 * covers: a non-payer's, a receipt's, or lines that do not add up to the
 * goods. The rows of a movement always add up to its goods.
 */
const ClosingVatRowSchema = z.object({
  ratePercentage: z.number().int().nonnegative().nullable(),
  rateName: z.string().nullable(),
  base: MinorUnitsSchema,
  tax: MinorUnitsSchema,
  total: MinorUnitsSchema,
})
export type ClosingVatRow = z.output<typeof ClosingVatRowSchema>

/**
 * The money of a movement per account transaction, signed, in the
 * movement's currency; the parts add up to the movement's `amount`. A
 * refund has one part, of its method, with no transaction.
 */
const ClosingEntryPartSchema = z.object({
  transactionId: z.string().nullable(),
  method: ClosingMethodSchema,
  amount: MinorUnitsSchema,
  /** The satoshis of a bitcoin transaction. */
  sats: z.number().int().nullable(),
  /** The rate the payment's quote used, and when it was fetched. */
  exchangeRate: z.number().positive().nullable(),
  exchangeRateFetchedAt: z.number().int().nullable(),
  cardAuthCode: z.string().nullable(),
  cardSequenceNumber: z.string().nullable(),
})
export type ClosingEntryPart = z.output<typeof ClosingEntryPartSchema>

/**
 * One movement as a closing froze it (closing/0005). Append-only, as a
 * document's content: a newer app adds fields, never changes one.
 *
 * `amount` is the money that moved, signed (a refund below zero), and it is
 * `goods + tip + rounding + overpayment`.
 */
export const ClosingEntryContentSchema = z.object({
  /** The movement's moment: a settlement, `refundedAt`, `claimedAt`, or when a correction was booked. */
  movedAt: z.number().int(),
  /** The day of supply in Europe/Prague. */
  suppliedOn: DaySchema,
  /** The moment lies before the closing's period: the movement synced in late. */
  late: z.boolean(),
  method: ClosingMethodSchema,
  currency: FiatCurrencySchema,
  amount: MinorUnitsSchema,
  goods: MinorUnitsSchema,
  tip: MinorUnitsSchema,
  rounding: MinorUnitsSchema,
  overpayment: MinorUnitsSchema,
  parts: z.array(ClosingEntryPartSchema),
  vat: z.array(ClosingVatRowSchema),
  /** The documents the movement's VAT comes from: a sale's standing one, a refund's corrective one. */
  documents: z.array(z.object({ id: z.string(), number: z.string() })),
  /** The payment's number; for a refund, the refunded payment's. */
  paymentNumber: z.number().int().nullable(),
  /**
   * The same number as staff reads it, the day and device code before the serial
   * (`261215-A-17`, payment/0039), so two devices' payment 17 of one day stay
   * apart. Absent on entries frozen before codes, which read as
   * `paymentNumber`.
   */
  formattedPaymentNumber: z.string().nullable().optional(),
  /** The device that recorded the movement, and its name at the press. */
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
  /** For a refund: the number of the document its corrective document corrects. */
  originalDocumentNumber: z.string().nullable(),
  /** For a cash refund: the cash handed out (refund/0012). */
  cashHanded: MinorUnitsSchema.nullable(),
})
export type ClosingEntryContent = z.output<typeof ClosingEntryContentSchema>

const CurrencyAmountSchema = z.object({
  currency: FiatCurrencySchema,
  amount: MinorUnitsSchema,
})
export type CurrencyAmount = z.output<typeof CurrencyAmountSchema>

const HeldBackMovementSchema = z.object({
  movementKey: z.string(),
  kind: MovementKindSchema,
  paymentId: z.string(),
  refundId: z.string().nullable(),
  reason: HeldBackReasonSchema,
  movedAt: z.number().int(),
  method: ClosingMethodSchema,
  currency: FiatCurrencySchema,
  amount: MinorUnitsSchema,
})
export type HeldBackMovement = z.output<typeof HeldBackMovementSchema>

/**
 * The cash the owner puts in for the bitcoin they keep (closing/0006), per
 * currency: this closing's bitcoin and what earlier closings left owed.
 * Unconfirmed, both stay owed and the next closing carries them.
 */
const OwnerDepositSchema = z.object({
  currency: FiatCurrencySchema,
  bitcoin: MinorUnitsSchema,
  carried: MinorUnitsSchema,
  confirmed: z.boolean(),
})
export type OwnerDeposit = z.output<typeof OwnerDepositSchema>

/**
 * A closing's own facts, frozen at the press (closing/0005). Append-only.
 * Its totals by method, VAT and device are computed from its entries
 * (`closingTotals`), so each fact is stored once.
 */
export const ClosingContentSchema = z.object({
  number: z.string(),
  /** The previous cutoff: the opening's, for the first closing. */
  periodFrom: z.number().int(),
  previousNumber: z.string().nullable(),
  deviceName: z.string().nullable(),
  /** The closing device this press took closings over from. */
  takenOverFrom: z
    .object({ deviceId: z.string(), deviceName: z.string().nullable() })
    .nullable(),
  tipOwner: EetTipOwnerSchema,
  bitcoinOwner: BitcoinOwnerSchema,
  /** How many entries it wrote, and their sum per currency: the completeness check. */
  entryCount: z.number().int().nonnegative(),
  totals: z.array(CurrencyAmountSchema),
  heldBack: z.array(HeldBackMovementSchema),
  /** The drawer's movement: cash in less cash out, plus a confirmed owner's deposit. */
  cashMovement: z.array(CurrencyAmountSchema),
  ownerDeposits: z.array(OwnerDepositSchema),
})
export type ClosingContent = z.output<typeof ClosingContentSchema>
