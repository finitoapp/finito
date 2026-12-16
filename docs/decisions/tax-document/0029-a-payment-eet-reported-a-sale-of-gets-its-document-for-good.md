# 0029 A payment EET reported a sale of gets its document for good

Status: accepted
Date: 2026-12-16

## Context

`tax-document/0027` decides a payment's document from the policy its group
had when the payment counted as paid, or from staff's answer. A payment
that brought less counts as paid at its first claim, and EET reports what
that claim brought at once (`eet/0019`, `eet/0020`). When the rest arrives
later, the payment settles at that later moment and by the group of the
claim that settled it, so the policy read can be another one: a 250 CZK
sale reported to EET after 150 arrived under "always" was declined once the
document policy turned to "never" and the other 100 arrived. The sale stood
in EET with no document to carry its code, and the closing closed it from
its lines as if it had none. A staff "no" synced after the sale did the
same.

## Decision

- A payment EET holds a sale of, other than one of extra money
  (`eetSale.extraFrom` is null), gets a document: its document decision is
  `issue` whatever its group's policy, its settling claim and the moment it
  settled, or staff's answer say (`paymentDocumentDecision`,
  `derivePaymentDocumentState`).
- The documents switch stays the master switch: with documents off, before
  their moment, or in another currency the payment gets none, as
  `tax-document/0027` has it.
- The payment's document facts read whether such a sale exists
  (`eetReported`, an index seek per payment over `eetSale_paymentId`), so
  the issuing job, the payment detail, the question staff is asked, the
  marks and the closing all see the same decision. The document trigger
  counts EET sales so a sale synced on its own refreshes that decision.
- Extra money's own sale commits nothing: it is no longer created
  (`eet/0020`), and one an older version made reports money above the
  payment, not the payment.

## Alternatives considered

- **Deciding a payment that brought less at its first claim for good.** It
  would also fix the decision before EET reported anything, for payments
  EET never reports, and change `tax-document/0027`'s moment for every
  payment.
- **Refusing a "no" once the sale exists, and nothing more.** A later claim
  of another group or a later policy flips the decision without any
  answer.

## Consequences

- A payment whose sale was created under "always" or a "yes" keeps a due
  document after any later change; staff can no longer decline it, and the
  question offers no "without document" for it (`documentQuestionOf` asks
  nothing once both are decided).
- A payment whose document was issued, reported, then cancelled without a
  refund owes a document again.
- The issuing job and the closing read one more `EXISTS` per payment.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > a sale EET reported keeps the payment's document, whatever its settling claim, its group's later policy or staff's no says, but not with documents off`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > keeps a payment whose short first settlement EET reported to its document when the rest arrives, by any method, after documents turned to never`
