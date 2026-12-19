# 0018 A surplus document is cancelled by a corrective document for all of it

Status: accepted
Date: 2026-12-04

## Context

Two devices that could not see each other can each issue a document for
one payment, and both rows are kept (`tax-document/0002`). Each document
that states VAT owes it until it is corrected (ZDPH § 108 odst. 4
písm. g)). The payment detail told the merchant to correct the surplus one
outside the app (`tax-document/0009`). Corrective documents exist since
`tax-document/0017`, and an issued document never changes.

## Decision

- On a payment with two standing documents, the payment detail offers to
  cancel each standing document nothing corrected yet, behind the `refund`
  permission through `pressBehindPermission`, as a refund needs it, and
  asks staff to confirm with the document's number. One rule,
  `cancellableDocumentIds`, decides for both the payment detail and the
  action. When neither can be cancelled, the notice of two documents sends
  the surplus one outside the app.
- A document a refund corrected cannot be cancelled. With the other
  document cancelled whole, the corrected one stands for what was kept,
  and its correction for what came back.
- The device on which staff cancels issues at once a corrective document
  for the whole of the chosen document (`cancelSurplusDocument`,
  `draftDuplicateCancel`), of the kind its original calls for
  (`tax-document/0017`): every line, the recap and the total negated, the
  reason "Duplicitní doklad", the day of the cancel as its day of
  correction, and no row saying how money went back, since none did.
  Since `tax-document/0034` it also takes back the document's rounding, tip
  and money above the goods, names the document's day of supply, and says
  "Vráceno: nic".
- The corrective document is the cancel. It names the chosen document in
  `originalDocumentId` and no refund, and it is written in one batch with
  the device's series code when that is new. Neither issued document
  changes.
- The action reads the payment's documents again inside the lock of
  `tax-document/0004`, through a query no screen reads
  (`documentsBesideDocumentQuery`), so two presses leave one cancel. A
  document that can no longer be cancelled answers
  `DocumentNotCancellable`, which the press of both apps shows.
- A cancelled document stops counting as a document of its payment: the
  payment detail and the payment history no longer mark the payment as one
  with two documents, the bill's other payments no longer subtract its
  lines, and money only it covered counts as having arrived without a
  document. The payment detail keeps showing all three documents.

## Alternatives considered

- **A cancel flag on the document row.** It would write to an issued row,
  which no module does (`tax-document/0002`).
- **Deleting the surplus row.** The merchant keeps every document it issued
  (§ 35 odst. 2).
- **Cancelling a corrected document for what it still holds.** The cancel
  would list no goods, only one row for the rest, while cancelling the
  other document whole leaves the corrected one standing for what was
  kept, each line as it was sold.

## Consequences

- Whether a duplicate is rightly undone by a corrective document, and with
  the day of the cancel, is question 9 for the tax adviser
  (`tax-documents-leave-experimental`).
- When the second document came with second money, staff also refunds that
  money. A refund by amount returns it first, as money above the goods
  (`tax-document/0017`).
- Two offline devices that each cancel a different one of the two leave the
  payment with no standing document. The payment detail then says what the
  payment is owed, as for a payment without a document, and its owner
  issues it again.
- When a refund corrected each of the two documents, as two offline
  devices that each correct a refund against a different one do, neither
  can be cancelled, and the notice of two documents sends the surplus one
  outside the app.
- Two documents under one number (`tax-document/0032`) offer only the later
  one for cancelling, and the cancel sends EET nothing.
- Two offline devices that each cancel the same document cancel it twice.
  The later cancel is a surplus corrective document
  (`tax-document/0017`), named on the payment detail and marked in the
  payment history.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > cancelling one of two documents issues a corrective document for the whole of it, with Duplicitní doklad and the day of the cancel, and neither issued row changes`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > a payment with one document cannot be cancelled this way`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > a document a refund already corrected cannot be cancelled, and the other one can`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > a document two devices each cancelled marks the payment with its surplus correction, and the overview reads only that document and its corrections`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > two devices that each cancel a different one of two documents leave none standing, and the payment's owner issues it again`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a payment's standing documents > a payment whose surplus document was cancelled carries no mark of two documents and gets no third`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > keeps a duplicate cancelled by a corrective document listed, and counts only the standing documents`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > offers to cancel each standing document of a payment that has two, never one a refund corrected, and none once one is cancelled`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > once no document stands, says what the payment is owed as for a payment without one`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > surplusCorrectionIds > a document cancelled twice: the later cancel is the surplus`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > surplusCorrectionIds > a cancel beside a refund's correction corrects more than the document listed, and is the surplus`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > counts the money a cancelled duplicate covered as arriving without a document`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a cancelled duplicate says Duplicitní doklad and that no money went back`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a cancelled duplicate prints Důvod: Duplicitní doklad, the duplicate's day of supply, what it takes back beyond the goods and that no money went back`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a payment has two documents and the surplus one is cancelled`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says nothing of two documents once one of them is cancelled`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says the surplus one of two documents is corrected outside the app when neither can be cancelled here`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names a surplus corrective document and sends it outside the app, and says what the payment is owed once no document stands`
- `packages/app-shared/src/payment-documents.test.ts > cancelRefusal > says a document that can no longer be cancelled is not cancelled, and nothing once it was`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > asks for the refund permission and a confirmation naming the document before it cancels, and two presses cancel once`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > a device without the refund permission cancels nothing`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows both documents of a payment, says it has two and offers to cancel each`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > after the cancel shows all three documents, no longer says the payment has two and offers no other cancel`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDocumentMark > stops marking a payment once its surplus document is cancelled`
