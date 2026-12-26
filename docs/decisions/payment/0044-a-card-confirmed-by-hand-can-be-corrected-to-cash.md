# 0044 A card confirmed by hand can be corrected to cash

Status: accepted
Date: 2026-12-26

## Context

Staff who confirm a card payment by hand (payment/0035) can confirm the
wrong one: the customer paid in cash. The payment is paid either way, but
the register then holds more cash than the records say, the card payments
include one the terminal never took, and the accountant books it as a card.

The only way out was a refund in cash, which records money leaving the
register that nobody handed out, sends a reversal to EET and issues a
corrective document. Other registers offer a change of the payment method
after the sale; Dotykačka warns that it only corrects the records.

## Decision

`correctCardPaymentToCash` corrects such a payment to cash. It changes the
records and moves no money.

- **Only from card to cash, only once.** There is no way back.
- **Only a card confirmed by hand.** The payment's one claim is staff's
  (`manual`), its transaction is the whole payment on the card account, and
  the terminal approved nothing (`approvedAt`, `authCode` and `refundId` are
  empty; approvals from before payment/0010 are claimed `manual` too). A
  canceled or refunded payment is refused, and so is one whose goods or whole
  amount cash would round. An attempt whose outcome is unknown does not stop
  it: the card tab opens the terminal by itself, so many have one.
  Everything else fails with `PaymentNotCorrectableToCash`, and with
  `CashRegisterAccountNotFound` while cash payments are off.
- **The same money.** The claimed account transaction is moved to the cash
  register under its own id. The document and the EET sale name the
  transaction, so nothing is issued or reported again. The claim keeps its
  moment and its device and records when and on which device it was corrected
  (`correctedToCashAt`, `correctedToCashDeviceId`).
- **EET** hears nothing about a sale it has, as a sale carries no payment
  method. A payment only cash's policy reports (eet/0019) is reported after
  the correction.
- **An issued document stays as it is**, with the card on it. The
  accountant's export says cash (closing/0023).
- **A SwitchioPay approval that arrives after it** is recorded as a second
  transaction, under an id of its own. The card was charged after all, so the
  payment reads as paid twice and staff settle the excess.

Finito offers it out of the way, as it is rare: in the ⋯ menu of the
payment's detail, and as one sentence on the refund screen once staff choose
cash from the register, where the mistake would otherwise be paid out. It
asks for the permission to confirm payments (`confirm`), as the confirmation
by hand did. Before it is done the app says that it only corrects the records
for accounting and that no money moves, and what happens to the register, EET
and the document. The payment's history keeps both the card and its
correction.

## Alternatives considered

- **Delete the card's transaction and claim and write cash ones.** The
  document and the EET sale name the transaction, so the payment would read
  as money without a document and could be documented and reported again.
- **Correct cash to card as well.** Nothing vouches for a card that was not
  charged by the terminal, and it would take cash out of the records.
- **A new document with the right method.** The sale did not change, and the
  way of payment is not a required part of a document. A corrective document
  would only double the paperwork.
- **A button on the payment's detail.** It would invite staff to use it in
  place of a refund.

## Consequences

- A correction made after the accountant took the period's export changes
  what the export of that period says.
- A terminal approval recorded on one device and a correction made on another
  before they sync write the same transaction, and the later write wins.
  The approval stays on the payment's card details.
- Statistics and the sales export count the payment as cash from then on, on
  the day it was paid.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > moves the same money to the cash register and keeps when and where it was confirmed`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > is refused for a card the terminal approved`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > is refused once part of the payment was refunded, and while cash payments are off`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > a SwitchioPay approval that arrives after it records the card as more money`
- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > names the claim and the transaction of a card confirmed by hand`
- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > is not for a payment $name`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a card corrected to cash once: nothing more after its card sale, its sale when only cash is reported (payment/0044)`
- `packages/app-shared/src/payment-documents.test.ts > cashCorrectionEet > changes nothing for a sale EET has, or gets either way`
- `packages/app-shared/src/payment-documents.test.ts > cashCorrectionEet > sends the sale only cash's policy reports, and says nothing about one that stays out`
