import { createIdFromString } from "@evolu/common"

import type {
  AccountTransactionId,
  CashCorrectableKind,
} from "../account-transaction/account-transaction-types.ts"
import type { PaymentReconciliation } from "../payment/payment-queries.ts"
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

/** What tells whether two of a payment's claims are of one transfer. */
export type TransferClaim = Pick<
  PaymentReconciliation,
  | "id"
  | "source"
  | "claimedAt"
  | "deviceId"
  | "accountTransactionId"
  | "accountId"
  | "transactionKind"
  | "transactionAmount"
  | "transactionCurrency"
  | "bankReference"
>

/**
 * The claim staff made by confirming by hand the transfer the bank now lists
 * as `transfer` (payment/0047): a transfer of the same amount to the same
 * account that no bank listed yet.
 */
export const confirmedTransferOf = (
  claims: ReadonlyArray<TransferClaim>,
  transfer: Pick<
    TransferClaim,
    | "accountTransactionId"
    | "accountId"
    | "transactionAmount"
    | "transactionCurrency"
  >
): TransferClaim | undefined =>
  claims.find(
    (claim) =>
      claim.source === "manual" &&
      claim.transactionKind === "iban" &&
      claim.bankReference === null &&
      claim.accountTransactionId !== transfer.accountTransactionId &&
      claim.accountId === transfer.accountId &&
      claim.transactionAmount === transfer.transactionAmount &&
      claim.transactionCurrency === transfer.transactionCurrency
  )

/**
 * A payment's transfer that both staff and the bank recorded, or `null`: the
 * confirmed claim and the bank's that may replace it (payment/0047).
 */
export const repeatedTransferOf = (
  claims: ReadonlyArray<TransferClaim>
): {
  readonly confirmed: TransferClaim
  readonly listed: TransferClaim
} | null => {
  for (const listed of claims) {
    if (listed.bankReference === null) continue
    const confirmed = confirmedTransferOf(claims, listed)
    if (confirmed !== undefined) return { confirmed, listed }
  }
  return null
}
