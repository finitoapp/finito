# 0009 The payment detail says what must be done outside the app

Status: superseded by tax-document/0020
Date: 2026-12-03

## Context

This change issues the document every ordinary sale needs and stops there.
What it leaves out still binds the merchant:

- A document is owed within 15 days of the supply (ZDPH § 28 odst. 8). A
  document that waits for something the app cannot take never comes.
- Two documents of one payment (`tax-document/0002`) each state VAT, and
  each owes it until it is corrected (§ 108 odst. 4 písm. g)).
- After a refund that returns goods, the base is corrected within 15 days
  (§ 42 odst. 5), by a corrective document or, where the customer is not
  known well enough, in the merchant's records (§ 42 odst. 4 písm. b)
  bod 2). A non-payer's receipt states no VAT and has nothing to correct.

The app gives staff no way to hand it a line's rate, a buyer or the items
of a part payment, to cancel a document or to issue a corrective one. Each
comes with a later change. A merchant who waits on the app meanwhile misses
a deadline.

## Decision

The payment detail, in both apps and on every device of the account, shows
a payment's documents, and for everything this change cannot finish it says
what the merchant must do outside the app (`derivePaymentDocumentsView`):

| The payment | The payment detail says |
|---|---|
| has a document | the document as it was issued, and the EET code once there is one |
| has two documents | both, that the payment has two, and that the surplus one must be corrected outside the app |
| got more money after its document | how much arrived without a document |
| had goods refunded, and its document states VAT | that the document must be corrected outside the app within 15 days of the refund where the refund returned goods |
| waits for a value of the business identity | which value is missing |
| waits for a line's rate, its buyer or its items | what it waits for, that the app cannot issue this document and that the merchant must issue it outside the app |
| is settled and its owner has not issued | which device issues the document |
| was created by the CLI | that no device issues the document and the merchant must issue it outside the app |
| brought less than it asked | that it brought less than it asked |
| was settled before documents were on, or is not settled | nothing |

The payment history marks a payment whose document waits and a payment
with two documents (`derivePaymentDocumentMarks`). A payment whose document
its owner has only not issued yet carries no mark.

A refund changes no document and issues none.

## Alternatives considered

- **Saying nothing until the later changes ship.** The 15 days run either
  way, and staff would read a missing document as one that is coming.
- **A notification for a waiting document.** Left for a follow-up. The mark
  in the payment history is what shows it meanwhile.

## Consequences

- The merchant carries these cases by hand until
  `staff-gives-the-rate-a-line-lacks`, `part-payment-names-its-items`,
  `tax-document-above-10000-names-its-buyer`,
  `another-device-issues-on-request` and
  `refund-issues-a-corrective-document` ship.
- A tip refund asks for no correction, since a tip is in no base
  (`tax-document/0007`).
- A guest who paid in Qerko and whose document waits holds no statement of
  VAT until the merchant issues the document outside the app
  (`qerko/0016`).
- Since `tax-document/0012` staff gives a line's rate on the payment
  detail, and a document that waits for a rate no longer says it must be
  issued outside the app.
- Since `tax-document/0013` the payment detail of a document its owner has
  not issued names that device and offers to issue it here once both waits
  passed, the payment history marks the payment, and a payment the CLI
  created no longer says it must be issued outside the app.
- Since `tax-document/0016` the payment detail of a document that waits
  for its buyer takes the buyer, or issues the document without one, and
  says the document is due within 15 days instead of sending it outside
  the app.
- Since `tax-document/0017` a refund of goods gets a corrective document
  from the app, and the payment detail no longer asks for a correction
  outside the app. Since `tax-document/0018` it asks staff to cancel the
  surplus one of two documents, and offers the cancel.
- Since `tax-document/0019` the payment detail of a document that waits
  for its items, and of a payment that brought less than it asked, offers
  to name them, and says to issue the document outside the app only when
  they cannot be named here.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows a payment's document as it was issued, also while documents are off`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows two documents of one payment, each with its number`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > says how much money arrived after the document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says which device issues it, or that none does`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says what it waits for, that the payment brought less, or nothing`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > waits for the identity, for a rate and for the buyer`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentMarks > marks a payment whose document waits and one with two documents, and no payment whose document is only due`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says what else a document waits for and that it must be issued outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a payment has two documents and the surplus one is cancelled`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says how much arrived after the document, and nothing of a refund, which corrects the document itself`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says which device issues a document that is not issued yet, or that none does`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says the items of a payment of part of its bill must be named, outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says no device issues the document of a payment the CLI created`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows both documents of a payment, says it has two and offers to cancel each`
