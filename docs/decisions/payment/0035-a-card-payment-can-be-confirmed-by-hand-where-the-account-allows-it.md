# 0035 A card payment can be confirmed by hand where the account allows it

Status: accepted
Date: 2026-12-01

## Context

Finito takes a card payment by opening SwitchioPay, and only SwitchioPay's
approval records the money. That fails a merchant in three cases:
SwitchioPay fails or will not open, it is not installed on the device, or
the customer pays on another card terminal the business keeps. The customer
has paid, but the payment stays unpaid and its bill open.

A transfer the sync jobs cannot see can already be confirmed by hand
(`markPaymentPaidIban`), and cash always is. A card payment could not.

## Decision

The card terminal's account chooses whether staff may confirm a card
payment by hand, under Payment methods → Payment card
(`accountCardSwitchio.manualConfirm`). It is off by default: `null`, the
value of every row written before the column existed, reads as off.

`markPaymentPaidCard` records the confirmation as staff's, `manual`
(payment/0010), on the card account, as `markPaymentPaidIban` does for a
transfer. It refuses with `CardManualConfirmDisabled` when the account does
not allow it, so the rule holds for the CLI, an older app and the test
bridges as well as the screen. It refuses a canceled payment
(`PaymentCanceled`), as every confirmation by hand does (payment/0004).

The account transaction it writes has the id a SwitchioPay approval of the
same payment derives (`deriveManualPaymentAccountTransactionId`, from the
kind, the payment and the account), and so does the claim. An approval that
arrives after the confirmation, from a launch whose answer was lost,
restored or looked up (payment/0019), rewrites the same transaction and
claim: the money is recorded once, and the claim then reads `auto`. The
attempt's unknown outcome is left as it is; a paid payment asks for no
retry, and the late result clears it.

Only Finito offers it. The card tab stays where it is today, on a device
whose native SwitchioPay module is linked, never in the PWA. There, on a
device without SwitchioPay installed, the card tab offers only the
confirmation by hand and never opens the terminal by itself. The app always
asks staff to confirm before it records the payment. Nothing else is
captured: no card digits, authorization code or note.

## Alternatives considered

- **A separate account kind for a card charged outside SwitchioPay.** Its
  transaction id would differ from a SwitchioPay approval's, so a late
  approval of the same payment would record the money twice. Statistics
  and refunds would also split card payments into two kinds.
- **An app-wide feature switch** beside the website or reservations
  (settings/0009). Confirming by hand is a property of the card method, so
  it belongs in the card method's settings.

## Consequences

- A card payment confirmed by hand has no SwitchioPay approval, so no refund
  id (payment/0009). It cannot be reversed or refunded to the card from the
  app and is refunded in cash or outside it.
- One confirmed by mistake, when the customer paid in cash, is corrected to
  cash (payment/0044).
- The card terminal's closure (payment/0008) is unaffected; a payment
  charged on another terminal is not in SwitchioPay's batch.
- Statistics count it as a card payment, since its transaction's kind is
  `cardSwitchio`.
- EET reports it from the device that confirmed it, the claim's `deviceId`,
  as for any other claim (payment/0010).

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > confirming a card payment by hand (payment/0035) > records the money on the card account as confirmed by hand, once the account allows it`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > confirming a card payment by hand (payment/0035) > is refused while the card account does not allow it`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > confirming a card payment by hand (payment/0035) > is refused on a canceled payment`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > confirming a card payment by hand (payment/0035) > a SwitchioPay approval that arrives after it records the money once`
