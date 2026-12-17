# 0032 A document is its issuing device's row under its reservation, and takes the number its sale went out under

Status: accepted
Date: 2026-12-17

## Context

Since tax-document/0031 a document is issued under a number reserved at
the decision, and EET reports that number as the sale's pořadové číslo
(eet/0022). The document took the reservation's id. Two devices that issue
one payment's document under the same reservation while cut off from each
other — the owner's job and another device's press on "Issue here"
(tax-document/0013) — then wrote the same `taxDocument` row, and Evolu kept
only the later write, though two papers were handed out. That is what
tax-document/0002 set out to prevent.

A device that issues before the reservation its sale went out under
reaches it can also issue under a reservation of its own, so the document
and EET name different numbers. Nothing offline can prevent that.

Some documents the app does not issue at all: those that wait for items
the app cannot name, or short money with no naming (tax-document/0019,
0020), go outside the app, yet EET reports their reserved number.

The product owner decided on 2026-12-17.

## Decision

- A document's id is derived from the device that issues it and the
  reservation it is issued under (`issuedDocumentId`); its number, code,
  period and serial stay the reservation's. Two issuances under one
  reservation are two rows with one number.
- Two standing documents of one payment under one number are a duplicate
  of tax-document/0018: the payment detail and the history say the
  payment has two documents, and the later one (by `createdAt`) is offered
  for cancelling by a corrective document for all of it; the earlier one
  only when a refund corrected the later (`cancellableDocumentIds`).
- That cancel sends nothing to EET. EET holds one sale for the payment's
  settlement, both papers carry its one number and POK, and a reversal
  would under-report the revenue. A cancellation has no refund, so the EET
  job has nothing to reverse (eet/0023).
- A payment's document is issued under the reservation whose number its EET
  sale carries, when this device sees the sale, else under the earliest
  reservation no document was issued under yet (`paymentReservationsQuery`).
  A sale's `sequenceNumber` never changes once its row exists: the EET job
  creates no sale for a payment that has one, and a resend sends the stored
  row.
- A standing document whose number still differs from its sale's
  `sequenceNumber` does not show or print that sale's POK. The payment
  detail names both numbers for the merchant to settle outside the app
  (tax-document/0009, 0020). Nothing fixes it by itself. A sale sent under
  its payment's id, before documents numbered EET, is not a difference.
- The notice that sends a document outside the app names the number
  reserved for it (`paymentReservedNumberQuery`), so staff put on the
  paper the number EET reports.

## Alternatives considered

- **Keeping the reservation's id and letting one row win.** Loses an
  issued, possibly printed document (tax-document/0002).
- **Cancelling a duplicate under one number with a reversal in EET.** EET
  would hold less than the guest paid.
- **Renumbering a document to its sale's number after sync.** A document
  is frozen at issue (tax-document/0006).
- **Sending a second sale under the document's number.** Reports the
  revenue twice.

## Consequences

- A payment can have two rows with the same number; the accountant's
  export lists both, and the later one's cancel beside it.
- A document whose number differs from its sale's prints with no EET row,
  and the merchant settles the difference with the tax office or the
  accountant.
- The reservation a document was issued under is found by its number's
  code, period and serial, not by the document's id.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > issuedDocumentId > is one id per issuing device and reservation, so two devices issuing under one reservation write two rows`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: one number issued twice > a press on another device issues under the owner's reservation a row of its own, so a document another device issued under that number, cut off from it, stays beside it, and only the later is offered for cancelling`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > offers to cancel only the later of two documents issued under one number, and the earlier once a refund corrected the later`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: one number for the sale and its documents > cancelling a document issued a second time under the sale's number sends EET nothing: no reversal, no other sale`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: one number for the sale and its documents > a sale keeps the number it went out under when an earlier reservation arrives, and the document that waited for its buyer is issued under that number`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > saleDocumentEet > is none for a sale EET has under another number than the document's, and the code of one sent under its payment's id before documents numbered EET`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > names a standing document whose sale EET has under another number, and no cancelled one`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document whose sale EET has under another number does not show that sale's POK, to be settled outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names the number reserved for a document issued outside the app, which EET reports, so staff put it on the paper`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > names the number reserved for a document issued outside the app, so staff put it on the paper`
