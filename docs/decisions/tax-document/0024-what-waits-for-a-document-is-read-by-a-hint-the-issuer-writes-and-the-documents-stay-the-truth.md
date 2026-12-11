# 0024 What waits for a document is read by a hint the issuer writes, and the documents stay the truth

Status: accepted
Date: 2026-12-11

## Context

Each pass of the issuing job (`tax-document/0008`) and each read of the
documents overview loads every CZK payment with a claim or a confirmation
since the documents moment that has no standing document. "No standing
document" is an anti-join, which no index answers, so the read walked every
payment from the documents moment on. The pass runs after every claim,
document and refund. A review measured it (2026-12-11) on a seeded account
with documents and refunds: 1.3 ms at 1,000 payments, 19 ms at 10,000 and
149 ms at 50,000 on a desktop, once for the job and once more for an open
overview after every sale.

Evolu syncs a batch in parts (`closing/0009`), so a device can hold a hint
before the document it names, a document before its hint, or a claim that
came after its payment's document with no hint at all.

## Decision

- **The hints.** `payment` and `reconciliationClaim` get a nullable
  `taxDocumentId`, with an index on `(taxDocumentId, confirmedPaidAt,
  isDeleted)` and `(taxDocumentId, claimedAt, isDeleted)`. A hint names a
  standing document of the payment.
- **Written with the document.** Issuing a standing document (a sale's, or
  one that replaces a receipt, `tax-document/0022`) names it in the same
  batch on the payment and on every claim of the payment
  (`markPaymentDocumented`, `markClaimsDocumented`). A corrective document
  names nothing, and nothing clears a hint.
- **Candidates.** The pass and the overview read the payments in a union of
  index seeks (`documentCandidateIds`):
  - claims and confirmations from the documents moment on with no hint;
  - claims and payments whose hint names a document that no longer stands:
    one a cancelling document names (`tax-document/0018`) or one a
    replacement names. The cancelling and replacing documents are read
    through `taxDocument(refundId, originalDocumentId)` and the covering
    `taxDocument(replacedDocumentId, isDeleted)`.

  The candidates are a superset. The query keeps every condition it had,
  so a wrong hint can make a payment a candidate but never takes a standing
  document from it or gives it one.
- **Late hints.** A candidate that holds a standing document after all (a
  claim that came after the document, a document issued before the hints,
  a hint naming a cancelled document beside one that still stands) is
  named by the next pass (`documentHintsToWriteQuery`,
  `writeLateDocumentHints`). The device that issued the standing document
  with the smallest id writes it, so the devices do not all write the same
  hint.
- **One payment's read stays by the documents.** Issuing a document for one
  payment reads it by its id (`undocumentedPaymentFactsQuery`) and ignores
  the hints.

## Alternatives considered

- **A hint on the payment only, with `(taxDocumentId, createdAt)`.** A
  payment from before the documents moment, or one never paid, keeps no
  hint for ever and would be walked on every pass; a claim from the
  documents moment on is what makes a payment owe a document.
- **Clearing the hint when a document is cancelled.** A device can cancel a
  document without having the claim its hint names yet, which would keep
  that hint for ever. Reading the hints that name a cancelled document
  covers that and every other order of arrival.
- **A hint written for payments that never owe a document.** Whether one
  owes it can change with a late claim or a new documents moment, so the
  hint would have to be taken back.

## Consequences

- At 50,000 payments the read of what waits takes 0.28 ms, the same as at
  1,000, against 149 ms before. Issuing one document reads its claims
  and writes the hints too: about 25 ms end to end at any size, against
  17 ms.
- What still grows: the cancelled and replaced documents, read on every
  pass. They are few against the payments.
- The hints are new columns, and no migration fills them. The first pass on
  each device names its own documents issued before this decision, in one
  batch: 1 s at 10,000 documents and 7.5 s at 50,000 on a desktop, then
  never again. Documents exist only since 2026-12-03, so an account holds
  days of them, not years.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what waits is read by hints > a standing document is named on its payment and its claims, and a corrective document names nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what waits is read by hints > a payment whose hint names a document since cancelled waits again, and the pass issues it a new one`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what waits is read by hints > a document that came without its hints is named by the device that issued it, and another device writes nothing`
- `packages/core/src/modules/tax-document/tax-document-query-plans.test.ts > the reads of one payment, document or refund, the issuing job's trigger and what waits for a document seek the history, never walk it`
