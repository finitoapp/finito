import { createIdFromString } from "@evolu/common"

import type {
  AccountTransactionId,
  CashCorrectableKind,
} from "../account-transaction/account-transaction-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { TimestampMsSchema } from "../shared/schema.ts"
import type { ReconciliationClaimRow } from "./reconciliation-claim.ts"
import type {
  ReconciliationClaimId,
  ReconciliationClaimWrite,
} from "./reconciliation-claim-types.ts"

/**
 * The id of a hand-made claim of `accountTransactionId` for `paymentId`, so
 * confirming the same movement twice re-uses the claim instead of adding one.
 */
export const deriveManualReconciliationClaimId = (
  paymentId: PaymentId,
  accountTransactionId: AccountTransactionId
): ReconciliationClaimId =>
  createIdFromString<"ReconciliationClaim">(
    `reconciliationClaim:manual:${paymentId}:${accountTransactionId}`
  )

/**
 * The claim an automatic match gives `paymentId` for `accountTransactionId`,
 * keyed by both so a replayed sync re-uses it instead of adding another.
 */
export const createAutomaticReconciliationClaim = (
  paymentId: PaymentId,
  accountTransactionId: AccountTransactionId,
  now: Date
): ReconciliationClaimWrite => ({
  id: createIdFromString<"ReconciliationClaim">(
    `reconciliationClaim:automatic:${paymentId}:${accountTransactionId}`
  ),
  deviceId: null,
  paymentId,
  accountTransactionId,
  source: "auto",
  claimedAt: TimestampMsSchema.decode(now.getTime()),
})

/**
 * What the claimed money was confirmed as before staff corrected it to cash,
 * or `null` when they did not. A correction that names no kind is from before
 * payment/0046, when only a card could be corrected.
 */
export const cashCorrectedKind = ({
  correctedToCashAt,
  correctedToCashFromKind,
}: Pick<
  ReconciliationClaimRow,
  "correctedToCashAt" | "correctedToCashFromKind"
>): CashCorrectableKind | null =>
  correctedToCashAt === null
    ? null
    : (correctedToCashFromKind ?? "cardSwitchio")
