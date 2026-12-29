import type {
  AccountTransactionId,
  AccountTransactionKind,
  CashCorrectableKind,
} from "../account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentRow } from "../payment/payment.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import type { TaxDocumentInput } from "./tax-document-types.ts"

export interface SettlementClaim {
  /** What documents name the money by (`documentedTransactionIdSql`). */
  readonly accountTransactionId: AccountTransactionId
  /**
   * The claimed transaction itself. It differs once the bank's record
   * replaced a transfer staff confirmed (payment/0047), and a document
   * issued by a device that saw only the bank's names it.
   */
  readonly recordedTransactionId: AccountTransactionId
  readonly deviceId: DeviceId | null
  readonly claimedAt: TimestampMs
  readonly kind: AccountTransactionKind
  /**
   * What staff corrected to cash (payment/0044), or `null`: `kind` says cash
   * now.
   */
  readonly correctedFrom: CashCorrectableKind | null
  readonly money: number
}

export interface CoveredClaims {
  readonly claim: SettlementClaim
  readonly coveredTransactionIds: ReadonlyArray<AccountTransactionId>
  readonly brought: number
}

export interface Settlement extends CoveredClaims {
  readonly settledAt: TimestampMs
}

export type PaymentSettlement =
  | { readonly type: "notPaid" }
  | ({
      readonly type: "broughtLess"
      readonly firstPaidAt: TimestampMs
    } & CoveredClaims)
  | ({
      readonly type: "settled"
      readonly firstPaidAt: TimestampMs
    } & Settlement)

type SettledPayment = Pick<
  PaymentRow,
  "amount" | "tipAmount" | "canceledAt" | "confirmedPaidAt"
>

/**
 * Strings by their UTF-16 code units: the same order on every device, which
 * a comparison by the device's language is not.
 */
export const byCodeUnits = (earlier: string, later: string): number =>
  earlier < later ? -1 : earlier > later ? 1 : 0

const claimsInOrder = (
  claims: ReadonlyArray<SettlementClaim>
): ReadonlyArray<SettlementClaim> =>
  [
    ...new Map(
      [...claims]
        .sort(
          (earlier, later) =>
            later.claimedAt - earlier.claimedAt ||
            byCodeUnits(later.deviceId ?? "", earlier.deviceId ?? "")
        )
        .map((claim) => [claim.accountTransactionId, claim])
    ).values(),
  ].sort(
    (earlier, later) =>
      earlier.claimedAt - later.claimedAt ||
      byCodeUnits(earlier.accountTransactionId, later.accountTransactionId)
  )

export const derivePaymentSettlement = (
  payment: SettledPayment,
  claims: ReadonlyArray<SettlementClaim>
): PaymentSettlement => {
  const readsCanceled =
    payment.canceledAt !== null && payment.confirmedPaidAt === null
  const ordered = claimsInOrder(claims)
  const [first] = ordered
  if (readsCanceled || first === undefined) return { type: "notPaid" }

  const readsPaidFrom = (claim: SettlementClaim): TimestampMs =>
    payment.confirmedPaidAt !== null &&
    payment.confirmedPaidAt > claim.claimedAt
      ? payment.confirmedPaidAt
      : claim.claimedAt
  const goods = calculatePaymentBaseAmount(payment)
  let brought = 0
  for (const [index, claim] of ordered.entries()) {
    brought += claim.money
    if (brought - payment.tipAmount >= goods) {
      return {
        type: "settled",
        firstPaidAt: readsPaidFrom(first),
        claim,
        coveredTransactionIds: ordered
          .slice(0, index + 1)
          .map((covered) => covered.accountTransactionId),
        brought,
        settledAt: readsPaidFrom(claim),
      }
    }
  }
  return {
    type: "broughtLess",
    firstPaidAt: readsPaidFrom(first),
    claim: first,
    coveredTransactionIds: ordered.map(
      (covered) => covered.accountTransactionId
    ),
    brought,
  }
}

export const moneyOutsideDocuments = (
  claims: ReadonlyArray<SettlementClaim>,
  transactionIdsDocumentsCover: ReadonlyArray<string>
): number =>
  claimsInOrder(claims)
    .filter(
      (claim) =>
        !transactionIdsDocumentsCover.includes(claim.accountTransactionId) &&
        !transactionIdsDocumentsCover.includes(claim.recordedTransactionId)
    )
    .reduce((total, claim) => total + claim.money, 0)

export const documentOwner = (
  payment: Pick<PaymentRow, "deviceId">,
  settlement: Pick<CoveredClaims, "claim">,
  input: Pick<TaxDocumentInput, "deviceId"> | null
): DeviceId | null =>
  input?.deviceId ?? settlement.claim.deviceId ?? payment.deviceId
