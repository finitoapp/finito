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

/** Singleton (`closingSettingsId`). */
export const closingSettings = {
  id: ClosingSettingsId,
  /** Whose the bitcoin received is; null reads as the business's. */
  bitcoinOwner: BitcoinOwnerSchema.nullable(),
} as const

export const closingIndexes = ((create) => [
  create("closing_cutoffAt").on("closing").column("cutoffAt"),
  create("closing_year_serial").on("closing").columns(["year", "serial"]),
  create("closingEntry_closingId").on("closingEntry").column("closingId"),
  create("closingEntry_movementKey").on("closingEntry").column("movementKey"),
  create("closingEntry_paymentId").on("closingEntry").column("paymentId"),
]) satisfies IndexesConfig

export type ClosingRow = InferTable<typeof closing>
export type ClosingEntryRow = InferTable<typeof closingEntry>
export type ClosingSettingsRow = InferTable<typeof closingSettings>
