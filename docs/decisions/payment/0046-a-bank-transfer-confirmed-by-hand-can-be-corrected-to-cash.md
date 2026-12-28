# 0046 A bank transfer confirmed by hand can be corrected to cash

Status: accepted
Date: 2026-12-28

## Context

Staff confirm a payment by the bank's QR code by hand wherever no bank is
connected. They can confirm it for a customer who paid in cash, and then the
register holds more cash than the records say and the accountant looks for a
transfer that never came. For a card the same mistake can be corrected
(payment/0044).

## Decision

`correctPaymentToCash` takes a bank transfer confirmed by hand as it takes a
card, under the rules of payment/0044: only to cash, once, in whole crowns,
before any refund, with the same permission and at the same two places in
Finito. Documents and EET stay as they are.

- **Only what staff confirmed.** The claim is staff's (`manual`) and its
  transaction carries no bank reference. A transfer the bank listed is never
  moved.
- **The claim remembers what was corrected** (`correctedToCashFromKind`), so
  the payment keeps the `transfer` group's document and EET policies, and its
  history names the transfer. A correction without a kind is a card's: it was
  made before this decision.
- **A transfer that comes after it** is recorded and claims the payment as any
  second transfer does (payment/0007). The customer paid twice, so the payment
  reads as overpaid. Staff confirming the same transfer by hand once more
  record nothing.
- **The app sends staff to the bank first.** The dialog says to check that the
  transfer really has not come, and that one that comes later is to be
  returned to the customer.

## Alternatives considered

- **Correct a card to a transfer, or cash to either.** Nothing vouches for
  money that nobody saw come.
- **Tell a card from a transfer by the transaction's derived id.** It needs no
  column, but every reader would have to know the account it was made for.

## Consequences

- Without a connected bank nothing in the app shows a transfer that comes
  after the correction. Staff find it on the bank's statement.
- A corrected transfer leaves the statistics' count of transfers confirmed by
  hand. Its amount is then expected in the register instead, and the payment's
  history keeps who corrected it and when.

## Enforced by

- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > names a bank transfer confirmed by hand (payment/0046)`
- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > is not for a payment $name`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > corrects a bank transfer confirmed by hand to cash, and confirming it once more after that records nothing (payment/0046)`
- `packages/core/src/modules/moneta-plugin/moneta-plugin-actions.test.ts > syncMonetaTransactions > a transfer that comes after its payment was corrected to cash claims it as overpaid (payment/0046)`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > a bank transfer corrected to cash keeps the transfer's policy, not the card's (payment/0046)`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > a $name EET never reports stays out of it once corrected to cash, which it does report, until staff report it (payment/0044)`
