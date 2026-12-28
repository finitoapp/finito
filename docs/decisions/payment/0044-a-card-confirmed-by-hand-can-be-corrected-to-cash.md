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

`correctPaymentToCash` corrects such a payment to cash. It changes the
records and moves no money. A bank transfer confirmed by hand is corrected
the same way (payment/0046).

- **Only from card to cash, only once.** There is no way back.
- **Only a card confirmed by hand.** The payment's one claim is staff's
  (`manual`), its transaction is the whole payment on the card account, and
  the terminal approved nothing (`approvedAt`, `authCode`, `maskedPan` and
  `refundId` are empty; approvals from before payment/0010 are claimed `manual` too). A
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
- **It touches no document and nothing in EET** (product owner,
  2026-12-26). It issues, drops and changes no document, and sends and
  cancels nothing in EET. An issued document keeps the card on it, while the
  accountant's export says cash (closing/0023). A corrected payment keeps the
  card group's document and EET policies (`PaymentDocumentDecision.group`,
  tax-document/0027, eet/0019), whatever cash's say: a document that was
  still to come comes under its reserved number and says cash, and one the
  card's policy does not issue does not appear.
- **What cash would get, staff give.** They can issue the document in the
  payment's detail, as for any other payment. When the card's policy keeps
  the payment out of EET and cash's would not, the detail asks whether to
  report it, though "never" asks nothing otherwise.
- **A SwitchioPay approval that arrives after it** is recorded as a second
  transaction, under an id of its own. The card was charged after all, so the
  payment reads as paid twice and staff settle the excess. Staff confirming
  the same card by hand once more record nothing.

Finito offers it out of the way, as it is rare: in the ⋯ menu of the
payment's detail, and as one sentence on the refund screen once staff choose
cash from the register, where the mistake would otherwise be paid out. It
asks for the permission to confirm payments (`confirm`), as the confirmation
by hand did. Before it is done the app says that it only corrects the records
for accounting and that no money moves, that the document and EET stay as
they are, and when the payment is staff's to report to EET. The payment's history keeps both the card and its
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
- **Treat it as cash for the policies from then on.** A press meant for the
  records would issue a document or send a sale, or drop a document whose
  number is reserved and which EET may have been told of.
- **Refuse it while a document waits.** The wait can be long, and the
  register is wrong all that time.
- **A button on the payment's detail.** It would invite staff to use it in
  place of a refund.

## Consequences

- A correction made after the accountant took the period's export changes
  what the export of that period says.
- A terminal approval recorded on one device and a correction made on another
  before they sync write the same transaction, and the later write wins.
  The approval stays on the payment's card details.
- A device that is offline during the correction and confirms the same card by
  hand after it writes the card back on sync, by the same rule.
- A cash payment can stay without a document or out of EET although the
  merchant's policy for cash says otherwise, until staff act on it.
- Statistics and the sales export count the payment as cash from then on, on
  the day it was paid.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > moves the same money to the cash register and keeps when and where it was confirmed`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > is refused for a card the terminal approved`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > is refused once part of the payment was refunded, and while cash payments are off`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > a SwitchioPay approval that arrives after it records the card as more money`
- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > names the claim and the transaction of a card confirmed by hand`
- `packages/core/src/modules/payment/payment-cash-correction-utils.test.ts > cashCorrectionOf > is not for a payment $name`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > correcting a card confirmed by hand to cash (payment/0044) > confirming the same card by hand once more after it records nothing`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > a card corrected to cash keeps the card's policy: no document is dropped or added, and one still to come says cash (payment/0044)`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > a card corrected to cash sends nothing more and keeps its document (payment/0044)`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > a $name EET never reports stays out of it once corrected to cash, which it does report, until staff report it (payment/0044)`
- `apps/native-app/src/features/shared/document-question.test.ts > documentQuestionOf > a card corrected to cash is asked about EET when only cash's policy would report it (payment/0044)`
- `packages/app-shared/src/payment-documents.test.ts > cashCorrectionNoticeKeys > says what the correction leaves of the document`
- `packages/app-shared/src/payment-documents.test.ts > cashCorrectionNoticeKeys > says nothing changes in EET, also for a sale it has while its policy is never`
- `packages/app-shared/src/payment-documents.test.ts > cashCorrectionNoticeKeys > leaves a payment only cash's policy reports to staff`
