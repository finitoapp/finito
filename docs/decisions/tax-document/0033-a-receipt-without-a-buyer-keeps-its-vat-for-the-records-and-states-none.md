# 0033 A receipt without a buyer keeps its VAT for the records and states none

Status: accepted
Date: 2026-12-19

## Context

A VAT payer's payment above 10 000 Kč issued without a buyer gets a "Doklad
o zaplacení" that is not a tax document and states no rate, base or VAT
(`tax-document/0016`). The merchant owes the VAT of that supply either way.
The document dropped each line's rate and its recap, so its content held no
VAT at all: both CSV exports (`closing/0013`, `closing/0017`) put the whole
amount under `Bez DPH`, and the accountant had to find such receipts and
split them by hand. Its refund inherited the missing rates.

## Decision

- A `receiptWithoutBuyer` keeps each line's rate and the VAT recap in its
  content, as a simplified tax document does (`draftDocument`). A
  `refundReceipt` correcting it takes them from it, as every correction
  takes its holdings from the original.
- What a guest reads states no rate, base or VAT for a document that is not
  a tax document: `documentText` leaves out each line's rate and the recap of
  a `receipt`, a `receiptWithoutBuyer` and a `refundReceipt`, by kind
  (`statesVat`). Every rendering goes through it: the printed document, the
  payment detail of both apps and the digital receipt.
- The accountant's exports and the documents overview read the content, so
  they show the VAT owed by rate.
- A receipt issued before this record stays without rates. Nothing rewrites
  it.

## Alternatives considered

- **Taking the VAT from the payment's lines in the export.** The export
  sums documents, and a second source for one document's VAT could disagree
  with the first.
- **Rewriting the receipts already issued.** A document is never changed
  once issued, and tax documents are still experimental, so few exist.

## Consequences

- An old receipt without a buyer still exports under `Bez DPH`; the
  accountant splits it by hand as before.
- A non-payer's `receipt` still holds no rates, since a non-payer owes no
  VAT (`linesOfKind`); the text hides them by kind all the same.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > is a receipt that keeps each line's rate and the VAT recap for a guest who names no buyer, and keeps the seller's DIČ`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > the device where staff chooses no buyer issues at once a receipt that keeps each line's rate for the records`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a VAT payer's receipt without a buyer says it is not a tax document, keeps the seller's DIČ and states no rate, though it holds them`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a VAT payer's refund of a receipt without a buyer states no rate or recap, though it holds them`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a VAT payer's receipt without a buyer keeps the seller, says it is not a tax document and states no VAT`
