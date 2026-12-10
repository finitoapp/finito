import type { IndexesConfig } from "@evolu/common/local-first"
import { z } from "zod"

import { DeviceId } from "../device/device-types.ts"
import { PaymentId } from "../payment/payment-types.ts"
import { ReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-types.ts"
import { RefundId } from "../refund/refund-types.ts"
import {
  type InferTable,
  NonEmptyString255Schema,
  PositiveIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  BitcoinOwnerSchema,
  ClosingEntryId,
  ClosingId,
  ClosingKindSchema,
  ClosingSettingsId,
  MovementKindSchema,
} from "./closing-types.ts"

/**
 * A closing (cs *uzávěrka*) or the opening, under the account's app owner.
 * Written once by `closing-actions.ts` and never changed (closing/0001).
 */
export const closing = {
  /** `closing:<deviceId>:<year>:<serial>`; an opening's `closing-opening:<deviceId>:<startDay>`. */
  id: ClosingId,
  kind: ClosingKindSchema,
  /** The device that pressed: the closing device from then on. */
  deviceId: DeviceId,
  /** Prague year of the cutoff and the serial in it; null for the opening. */
  year: PositiveIntegerSchema.nullable(),
  serial: PositiveIntegerSchema.nullable(),
  /** The press; for the opening, the start day's midnight in Prague. */
  cutoffAt: TimestampMsSchema,
  /** The closing this one continues; null for the opening. */
  previousClosingId: ClosingId.nullable(),
  /** `ClosingContentJson`; null for the opening. */
  contentJson: z.string().nullable(),
} as const

/** One movement a closing took, as it froze it (closing/0002). */
export const closingEntry = {
  /** From its closing and its movement key: never shared by two closings. */
  id: ClosingEntryId,
  closingId: ClosingId,
  /**
   * `sale:<paymentId>`, `refund:<refundId>`,
   * `extraMoney:<paymentId>:<accountTransactionId>`,
   * `correction:<movementKey>@<closingId>`.
   */
  movementKey: NonEmptyString255Schema,
  kind: MovementKindSchema,
  /** Every movement belongs to one payment: the payment detail's lookup. */
  paymentId: PaymentId,
  refundId: RefundId.nullable(),
  reconciliationClaimId: ReconciliationClaimId.nullable(),
  /** The closing that took the movement twice, for a correction. */
  correctsClosingId: ClosingId.nullable(),
  /** `ClosingEntryContentJson`: the movement as frozen. */
  contentJson: z.string(),
} as const

/**
 * Local-only (the leading underscore keeps Evolu from syncing it): a closing
 * this device verified (closing/0009), its row id the closing's. It lives in
 * the app database, not the device database, so it goes with it: an account
 * removed and added again verifies every closing anew as its rows sync back.
 */
export const _closingVerified = {
  id: ClosingId,
} as const

/** Singleton (`closingSettingsId`). */
export const closingSettings = {
  id: ClosingSettingsId,
  /** Whose the bitcoin received is; null reads as the business's. */
  bitcoinOwner: BitcoinOwnerSchema.nullable(),
} as const

export const closingIndexes = ((create) => [
  create("closing_cutoffAt").on("closing").column("cutoffAt"),
  create("closing_year_serial").on("closing").columns(["year", "serial"]),
  // A closing's entry count and the payments its entries name, from the
  // index alone (closing/0005, closing/0009).
  create("closingEntry_closingId_isDeleted_paymentId")
    .on("closingEntry")
    .columns(["closingId", "isDeleted", "paymentId"]),
  // The closings a correction names: which took a movement twice (closing/0002).
  create("closingEntry_correctsClosingId_isDeleted")
    .on("closingEntry")
    .columns(["correctsClosingId", "isDeleted"]),
  create("closingEntry_movementKey").on("closingEntry").column("movementKey"),
  // A payment's entries, and from the index alone whether any could be a
  // double take (`suspectPaymentSql`, closing/0009).
  create("closingEntry_paymentId_isDeleted_movementKey_kind")
    .on("closingEntry")
    .columns(["paymentId", "isDeleted", "movementKey", "kind"]),
]) satisfies IndexesConfig

export type ClosingRow = InferTable<typeof closing>
export type ClosingEntryRow = InferTable<typeof closingEntry>
export type ClosingSettingsRow = InferTable<typeof closingSettings>
