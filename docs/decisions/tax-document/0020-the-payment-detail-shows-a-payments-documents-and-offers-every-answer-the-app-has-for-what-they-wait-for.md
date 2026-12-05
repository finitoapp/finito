# 0020 The payment detail shows a payment's documents and offers every answer the app has for what they wait for

Status: accepted
Date: 2026-12-04

## Context

A document is owed within 15 days of the supply (ZDPH § 28 odst. 8), a
document that states VAT owes it until it is corrected (§ 108 odst. 4
písm. g)), and a refund of goods is corrected within 15 days (§ 42
odst. 5). A merchant who waits on the app for something it cannot do
misses a deadline, and one who is not told a document waits misses it
too.

`tax-document/0009` listed what the payment detail sent the merchant to do
outside the app. Since then staff gives a line's rate (`tax-document/0012`),
issues a document its owner has not issued (`tax-document/0013`), gives the
buyer above 10 000 Kč (`tax-document/0016`), gets a refund's corrective
document (`tax-document/0017`), cancels a surplus document
(`tax-document/0018`) and names the items of a part payment or of short
money (`tax-document/0019`) in the app.

## Decision

The payment detail, in both apps and on every device of the account,
shows a payment's documents and, for each state of them, says what it is
and offers what the app can do about it (`derivePaymentDocumentsView`,
`paymentDocumentNotices`):

| The payment | The payment detail says | and offers |
|---|---|---|
| has a document | the document as it was issued, its EET code once EET confirmed its sale, and each corrective document under the document it corrects | the ways out of `tax-document/0011` and `tax-document/0021` |
| has two standing documents | that it has two and the surplus one is cancelled | the cancel of each one no refund corrected, behind `refund` and a question |
| has two standing documents and none can be cancelled | that both stand and the surplus one is corrected outside the app | nothing |
| has a surplus corrective document | its number, and that it is corrected outside the app | nothing |
| has a document this version cannot read | that it cannot be read and the app needs an update | nothing |
| got money after its document | how much arrived without a document | nothing |
| has no document left standing | what it is owed, as a payment without a document | as below |
| waits for a value of the business identity | which values are missing | nothing, the values are entered in settings |
| waits for a line's rate | which lines have no rate | the rate of each line, behind `confirm` |
| waits for its buyer above 10 000 Kč | that it waits for its buyer and is due within 15 days | the buyer, or issuing without one with its warning, behind `confirm` |
| waits for its items | that its items must be named | the lines left to name, behind `confirm` and a question |
| waits for items the app cannot name here | that its items must be named and the document issued outside the app | nothing |
| brought less than it asked | that it brought less than it asked, and when its items cannot be named here that the document is issued outside the app | the lines left to name when they can be named here, behind `confirm` and a question |
| is owed a document its owner has not issued | which device issues it, or that no device does | after both waits of `tax-document/0013`, that it was not issued and Issue here, behind `confirm` |
| brought no more than its tip | that it brought less than it asked | nothing, since no document is owed for a tip |
| is not paid, was first paid before documents were on, is not in CZK, or has no document while documents are off | nothing | nothing |

A demo account shows no documents. The payment history marks a payment
whose document waits, one with two standing documents, one with a surplus
corrective document, and one its owner has not issued once Issue here is
offered (`derivePaymentDocumentMarks`,
`documentMarksAt`). A payment that brought less than it asked, and one
whose document is only due, carry no mark.

## Alternatives considered

- **Sending every document the first release could not finish outside the
  app.** The app now finishes all of them but the cases the table names.

## Consequences

- The merchant goes outside the app only for a surplus corrective document,
  for two standing documents of which none can be cancelled, and for items
  the app cannot name here.
- A refund's corrective document also shows on its refund detail
  (`tax-document/0017`).
- Since `tax-document/0022` the payment detail also offers a tax document
  for a buyer after a receipt without one, behind `confirm`, and says on a
  replaced receipt which document replaced it. It sends the merchant
  outside the app for a tax document it cannot issue after a receipt, and
  for one to correct after a refund corrected the receipt it replaced.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows a payment's document as it was issued, also while documents are off`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows two documents of one payment, each with its number`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > keeps a document it cannot read as issued, and says how many it could not read`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > says how much money arrived after the document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > lists each corrective document under the document it corrects, with its refund's reversal code and never the sale's`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > offers to cancel each standing document of a payment that has two, never one a refund corrected, and none once one is cancelled`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > once no document stands, says what the payment is owed as for a payment without one`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says which device issues it, or that none does`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says from when this device offers to issue it here, once it saw it due`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says what it waits for, that the payment brought less, or nothing`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > there is none while documents are off, before they were on, in another currency and without money`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentMarks > marks a payment whose document waits and one with two documents, and no payment whose document is only due`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentMarksAt > marks a payment its owner has not issued once issue here is offered, beside the other marks`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > a document two devices each cancelled marks the payment with its surplus correction, and the overview reads only that document and its corrections`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > short money that brought no more than its tip gets no document and offers nothing, and money above its tip is named`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says nothing beside a single document nothing happened to`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says how much arrived after the document, and nothing of a refund, which corrects the document itself`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a payment has two documents and the surplus one is cancelled`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says the surplus one of two documents is corrected outside the app when neither can be cancelled here`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names a surplus corrective document and sends it outside the app, and says what the payment is owed once no document stands`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document cannot be read by this version of the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names the missing identity values, which the merchant fills in the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names the lines a document waits for a rate on, and never sends it outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document above 10 000 Kč waits for its buyer and is due within 15 days, and never sends it outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document waits for its items, and never sends it outside the app while they can be named here`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says what else a document waits for and that it must be issued outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a payment brought less than it asked`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says short money whose items cannot be named here must be documented outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says money that brought no more than its tip brought less than it asked, and nothing more, since no document is owed`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says which device issues a document that is not issued yet, or that none does`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says which device has not issued a document once it can be issued here, and never sends it outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows a document with its heading, number, date of issue, lines, recap and totals`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows the EET code of the sale that reports the document's settlement once it is confirmed`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows both documents of a payment, says it has two and offers to cancel each`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > asks for the refund permission and a confirmation naming the document before it cancels, and two presses cancel once`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > lists a refund's corrective document under the document it corrects, with the reversal's EET code and never the sale's`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says a document cannot be read by this version of the app, and never that it is not issued`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says how much money arrived after the document`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > names the identity value a document waits for`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > names the line without a rate and offers to choose its rate, never outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > asks a document above 10 000 Kč for its buyer, says it is due within 15 days and offers to issue without one with its warning, never outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says the items of a payment of part of its bill must be named, outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > offers to name what a payment that brought less paid, never outside the app, and no longer once its document is issued`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says which device issues a document its owner has not issued yet`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says no device issues the document of a payment the CLI created`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > offers to issue here 10 minutes after the settlement, naming the device that has not issued, and not before`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says a payment brought less than it asked`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows nothing for a payment settled before documents were on, without documents on, or on a demo account`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDocumentMark > marks a payment whose document waits, one with two documents and one its owner has not issued, and no other`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > offers the lines left, names whole pieces and an amount of a line, and saving after its question issues the document with exactly those items`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > a device without the permission asks no question and issues nothing`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > a device without the permission saves no buyer and issues nothing`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > a device without the refund permission cancels nothing`
- `packages/app-shared/src/payment-documents.test.ts > chooseLineRates > a device without the permission is asked for no rate and gives none`
