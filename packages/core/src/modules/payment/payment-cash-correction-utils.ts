import {
  type AccountTransactionId,
  type CashCorrectableKind,
  CashCorrectableKindSchema,
} from "../account-transaction/account-transaction-types.ts"
import type { ReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-types.ts"
import type { PaymentRow } from "./payment.ts"
import { isCashPayable, roundCashAmount } from "./payment-cash-utils.ts"
import type { PaymentReconciliation } from "./payment-queries.ts"
import { calculatePaymentBaseAmount } from "./payment-tip-utils.ts"

/** The claim and the transaction a correction to cash rewrites. */
export interface CashCorrection {
  readonly claimId: ReconciliationClaimId
  readonly accountTransactionId: AccountTransactionId
  /** What staff confirmed by hand. */
  readonly fromKind: CashCorrectableKind
}

/**
 * What correcting a payment to cash rewrites (payment/0044, payment/0046), or
 * `null` for a payment it is not for: its only money is a card no terminal
 * approved or a transfer no bank listed, which staff confirmed by hand,
 * nothing of it was refunded, and cash takes its goods and its whole amount
 * without rounding.
 */
export const cashCorrectionOf = ({
  payment,
  reconciliations,
  card,
  refundCount,
}: {
  readonly payment: Pick<
    PaymentRow,
    "amount" | "tipAmount" | "currency" | "canceledAt"
  >
  /** `paymentReconciliationsQuery`. */
  readonly reconciliations: ReadonlyArray<
    Pick<
      PaymentReconciliation,
      | "id"
      | "source"
      | "accountTransactionId"
      | "transactionKind"
      | "transactionAmount"
      | "bankReference"
    >
  >
  /**
   * `paymentCardSwitchioByIdQuery`. Approvals recorded before payment/0010
   * are claimed `manual` too, so the terminal's own answer tells them apart.
   */
  readonly card:
    | {
        readonly approvedAt: number | null
        readonly authCode: string | null
        readonly maskedPan: string | null
        readonly refundId: string | null
      }
    | undefined
  readonly refundCount: number
}): CashCorrection | null => {
  const [claim, ...others] = reconciliations
  const fromKind = CashCorrectableKindSchema.safeParse(claim?.transactionKind)
  if (
    claim === undefined ||
    others.length > 0 ||
    claim.accountTransactionId === null ||
    claim.source !== "manual" ||
    !fromKind.success ||
    claim.bankReference !== null ||
    claim.transactionAmount !== payment.amount ||
    payment.canceledAt !== null ||
    refundCount > 0
  ) {
    return null
  }
  const approvedByTerminal =
    card !== undefined &&
    (card.approvedAt !== null ||
      card.authCode !== null ||
      card.maskedPan !== null ||
      card.refundId !== null)
  if (approvedByTerminal || !isCashPayable(payment)) return null

  const isWholeInCash = [
    payment.amount,
    calculatePaymentBaseAmount(payment),
  ].every(
    (amount) =>
      roundCashAmount({ amount, currency: payment.currency }) === amount
  )
  return isWholeInCash
    ? {
        claimId: claim.id,
        accountTransactionId: claim.accountTransactionId,
        fromKind: fromKind.data,
      }
    : null
}
