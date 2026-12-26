import { createIdFromString } from "@evolu/common"

import type { AccountId } from "../account/account-types.ts"
import type { CashuOperationId } from "../cashu/cashu-types.ts"
import type { PaymentAccountKind, PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { parseLightningInvoice } from "../shared/lightning-invoice-utils.ts"
import type { Currency, NonEmptyString } from "../shared/schema.ts"
import type { AccountTransactionId } from "./account-transaction-types.ts"

/**
 * Written out verbatim, not assembled from the kind: they are not symmetrical
 * (the IBAN one carries a `manual` segment, the others do not), and changing
 * any of them would record a second settlement for every payment already
 * confirmed.
 */
const manualPaymentTransactionIdPrefixes = {
  cashRegister: "accountTransaction:cashRegister:payment:",
  iban: "accountTransaction:iban:manual:payment:",
  cardSwitchio: "accountTransaction:cardSwitchio:payment:",
  qerkoTerminal: "accountTransaction:qerkoTerminal:payment:",
  qerkoPayment: "accountTransaction:qerkoPayment:payment:",
} satisfies Record<PaymentAccountKind, string>

/**
 * The id a hand-confirmed payment's movement is recorded under, so a retried
 * confirmation lands on the row already there instead of counting the money
 * twice.
 */
export const deriveManualPaymentAccountTransactionId = ({
  accountKind,
  paymentId,
  accountId,
}: {
  readonly accountKind: PaymentAccountKind
  readonly paymentId: PaymentId
  readonly accountId: AccountId
}): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `${manualPaymentTransactionIdPrefixes[accountKind]}${paymentId}:${accountId}`
  )

/**
 * The id a card's money is recorded under when its payment's own card
 * transaction was corrected to cash (payment/0044): both are real money, so
 * the approval must not take the cash's row back.
 */
export const deriveCardTransactionIdAfterCashCorrection = ({
  paymentId,
  accountId,
}: {
  readonly paymentId: PaymentId
  readonly accountId: AccountId
}): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `${manualPaymentTransactionIdPrefixes.cardSwitchio}${paymentId}:${accountId}:afterCashCorrection`
  )

/** The id a cash refund's movement out of the drawer is recorded under. */
export const deriveCashRefundAccountTransactionId = (
  refundId: RefundId
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:cashRegister:refund:${refundId}`
  )

/** The id the money a card refund took back through Qerko is recorded under. */
export const deriveQerkoRefundAccountTransactionId = (
  refundId: RefundId
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:qerkoTerminal:refund:${refundId}`
  )

/**
 * The id the money a refund to the card took back through the SwitchioPay
 * terminal is recorded under (refund/0007).
 */
export const deriveSwitchioRefundAccountTransactionId = (
  refundId: RefundId
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:cardSwitchio:refund:${refundId}`
  )

/** The id the money a Qerko payment's refund took back is recorded under. */
export const deriveQerkoPaymentRefundAccountTransactionId = (
  refundId: RefundId
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:qerkoPayment:refund:${refundId}`
  )

/**
 * The id a Spark transfer's movement is recorded under. Exported because a
 * Lightning withdrawal records, before it sends, the id the Spark sync job
 * will later write its movement under.
 */
export const deriveSparkAccountTransactionId = (
  sparkTransferId: NonEmptyString
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:spark:${sparkTransferId}`
  )

/**
 * The id a Cashu operation's movement is recorded under: one per operation,
 * whichever device or app books it (cashu/0005).
 */
export const deriveCashuAccountTransactionId = (
  cashuOperationId: CashuOperationId
): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:cashu:${cashuOperationId}`
  )

/**
 * The id a payment settled to a Lightning address is recorded under: the
 * account and the invoice's payment hash, so two devices that saw the same
 * preimage write one row (lightning-address/0002).
 */
export const deriveLightningAddressAccountTransactionId = ({
  accountId,
  paymentHash,
}: {
  readonly accountId: AccountId
  readonly paymentHash: NonEmptyString
}): AccountTransactionId =>
  createIdFromString<"AccountTransaction">(
    `accountTransaction:lightningAddress:${accountId}:${paymentHash}`
  )

export interface AccountTransactionFee {
  readonly feeSats: number
  /**
   * The money apart from the fee: what the recipient got for an outgoing
   * movement, what the payer sent for an incoming one.
   */
  readonly principalSats: number
}

/**
 * The fee a bitcoin movement paid, worked out from what is recorded rather
 * than stored (account/0013): an on-chain exit's own `feeSats`, else what
 * left beyond the withdrawal's amount, else the gap between the movement and
 * its Lightning invoice. `null` when none of them knows it, or it is zero.
 */
export const deriveAccountTransactionFee = ({
  amount,
  currency,
  onchainFeeSats,
  withdrawalAmountSats,
  lnInvoice,
}: {
  readonly amount: number
  readonly currency: Currency
  readonly onchainFeeSats: number | null
  readonly withdrawalAmountSats: number | null
  readonly lnInvoice: string | null
}): AccountTransactionFee | null => {
  if (currency !== "BTC") return null
  const moved = Math.abs(amount)
  const outgoing = amount < 0
  const fee = (feeSats: number): AccountTransactionFee | null =>
    feeSats > 0 && feeSats < moved
      ? {
          feeSats,
          principalSats: outgoing ? moved - feeSats : moved + feeSats,
        }
      : null

  if (onchainFeeSats !== null) return fee(onchainFeeSats)
  if (outgoing && withdrawalAmountSats !== null)
    return fee(moved - withdrawalAmountSats)
  if (lnInvoice === null) return null
  const invoice = parseLightningInvoice(lnInvoice)
  if (!invoice.ok || invoice.value.amountSats === null) return null
  return fee(
    outgoing
      ? moved - invoice.value.amountSats
      : invoice.value.amountSats - moved
  )
}
