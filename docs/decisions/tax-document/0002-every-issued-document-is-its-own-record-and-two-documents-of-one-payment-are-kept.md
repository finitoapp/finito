# 0002 Every issued document is its own record, and two documents of one payment are kept

Status: accepted
Date: 2026-12-03

## Context

A merchant keeps every tax document it issued for 10 years (ZDPH § 35
odst. 2), with its content intact from issue to the end of that time (§ 34
odst. 1). A document that states VAT owes that VAT until it is corrected
(§ 108 odst. 4 písm. g)).

Devices of one account write offline and sync through Evolu, where the last
write of a column wins and nothing arbitrates. Two offline devices can each
settle the same payment, and the model keeps both claims as real money
(`docs/bill-payment-states.md`, Duplicate settlement). Each of those devices
then sees a settled payment without a document.

## Decision

- An issued document is one row of the synced `taxDocument` table. Its id is
  derived from the issuing device's id, its numbering code, the period of
  its series and the serial (`createTaxDocumentId`, tax-document/0026), so
  no two devices ever write the same row and
  last write wins has nothing to decide.
- The row holds the payment, the issuing device, the year and the serial as
  indexed columns, and the whole content as one JSON column
  (`tax-document/0006`). The issuing device writes it once, in
  `issueTaxDocument`. No module has an action that updates or deletes a
  document.
- A device issues only while it sees no document for the payment, and it
  reads the payment's documents once more inside the lock of
  `tax-document/0004`, so two tabs of one device issue one document.
- Two devices that could not see each other can each issue. Both rows stay
  as issued, each under its own number. The payment detail shows both and
  says the payment has two documents, and the payment history marks the
  payment.
- The app cancels neither. The payment detail says the surplus document
  must be corrected outside the app (`tax-document/0009`).

## Alternatives considered

- **An id derived from the payment, one row per payment.** This change's
  first design. Two offline devices that each settle one payment each issue
  at once, and last write wins would erase one issued, possibly printed
  document, which § 35 asks the merchant to keep.
- **Showing the document from the live rows, with a hash to prove it.** The
  live rows move, which § 34 forbids, and a hash cannot bring the old
  content back.

## Consequences

- Two documents of one payment both state VAT until one is corrected. The
  corrective document comes with `refund-issues-a-corrective-document`.
- One case nothing can flag: a device that issued and printed a document
  and was lost before the row synced. The guest holds a document the
  merchant no longer keeps, and since the row never arrives, no device can
  say so. A device that does come back never reuses the number
  (`tax-document/0004`).
- The table is append only for good, like every released Evolu table.
- Since `tax-document/0017` a corrective document is a row of the same
  table, naming its refund and the document it corrects. Since
  `tax-document/0018` staff cancels the surplus one of two documents with a
  corrective document for all of it, and both issued rows stay as they
  were.
- Since `tax-document/0031` a document's number is reserved before it is
  issued, and since `tax-document/0032` its id is derived from the issuing
  device and that reservation, so two devices that issue under one
  reservation still write two rows, with one number.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > createTaxDocumentId > is one id per device, code, period and serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a device that sees a document issues none`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > two tabs of one device running the job for one payment leave one document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: an issued document never changes > two documents two devices issued for one payment are two rows`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows two documents of one payment, each with its number`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentMarks > marks a payment whose document waits and one with two documents, and no payment whose document is only due`
