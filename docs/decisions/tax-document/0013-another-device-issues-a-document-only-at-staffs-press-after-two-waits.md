# 0013 Another device issues a document only at staff's press, after two waits

Status: accepted
Date: 2026-12-04

## Context

A document has one owner, the only device that issues it by itself
(`tax-document/0003`, `tax-document/0012`). A till that broke, was lost or
stays switched off leaves the documents it owned unissued, and a payment
the CLI created has no owner at all. The document is owed within 15 days
of the supply (ZDPH § 28 odst. 8).

Automatic takeover was rejected in `tax-document/0003`: a document can
become possible long after its settlement, when every device is past any
fixed wait, and two online devices would both issue. A person's press is
the one arbiter this store has.

A document becomes possible late when a rest payment's earlier payment gets
its document or the identity gets back a missing value. The fact that made
it possible can be old on arrival, written offline hours ago and synced only
now. The owner's job moves at once with every such fact
(`tax-document/0008`), so the owner issues within moments of receiving it.

## Decision

- When a document can be issued and has no row, the payment detail on every
  device of the account offers "Issue here", behind the `confirm`
  permission, and names the device that has not issued it, or says that no
  device has (`paymentDocumentNotices`, `pressBehindPermission`). The owner
  offers it too, for a job that did not issue. The payment history marks
  such a payment (`documentMarksAt`).
- Pressing it issues the document on this device, in this device's series
  (`issueTaxDocumentHere`).
- The offer waits for two moments, and starts at the later one
  (`issueHereFrom`):

  | Wait | Counted from | Read from |
  |---|---|---|
  | 10 minutes | the later of the settlement and the moment staff last gave something for the document | synced values, the same on every device |
  | 1 minute | the moment this device first saw that the document can be issued, since it started | this device's memory |

- The moment staff gave something is `givenAt` in the input's JSON
  (`tax-document/0012`), taken from the giving device's clock, the clock the
  settlement's `claimedAt` comes from (`TaxDocumentInputSchema`). Every
  version from this record on writes it beside `deviceId` and `lineRates`.
  An input written before has none: it is read with its rates and its
  device, and its 10 minutes count from the settlement.
- On every pass the issuing job notes which documents can be issued and
  keeps the moment it first saw each one (`issueDueTaxDocuments`,
  `createSeenDueDocumentsStore`). A document that stops being possible is
  forgotten, so one that becomes possible again waits its minute again. The
  note lives in memory: nothing stores or syncs it, the screens read it, and
  a restarted app waits the minute once more.
- The press issues inside the lock of `tax-document/0004`, which reads the
  payment's documents again, so two presses on one device, or a press beside
  the device's own job, leave one document.
- No device issues by itself what it does not own (`tax-document/0003`). A
  payment the CLI created waits for the press.

## Alternatives considered

- **The 10 minutes alone.** A document that becomes possible late is long
  past them when it arrives. Every device would offer it at the very sync
  on which its owner issues it, and a press there makes two documents.
- **The input row's `updatedAt` as the moment staff gave.** Evolu gives
  every device the same value, the time of the row's latest change. It runs
  on Evolu's clock, while the settlement and the waits run on the app's
  (`DateDep`), so the moment sits in the JSON with the input it dates.
- **The minute kept in the device database.** It is a fact about this run
  of the app, not about the payment. A restart costs one more minute, and
  nothing is left to clean up.
- **Automatic takeover after the two waits.** Rejected for the reasons of
  `tax-document/0003`.

## Consequences

- Staff who presses on a second device while the owner's document has not
  synced makes two documents of one payment. Both are kept and flagged
  (`tax-document/0002`), and `refund-issues-a-corrective-document` lets
  staff cancel the surplus one.
- An owner back from a long absence can issue before its first sync shows
  the document staff issued elsewhere. That is two documents too, kept and
  flagged.
- A device lost after it issued and printed, before its row synced, never
  shows its document, so the press issues a second one that nothing flags
  (`tax-document/0002`).
- The offer and the mark appear with nothing written: the screens count
  both waits on their own clock (`useNow`).
- The 10 minutes compare stamps written on other devices with this
  device's clock, so they hold as far as the devices' clocks agree. A
  device whose clock runs ahead offers early, and the local minute is the
  one wait such a clock cannot shorten.
- A payment the CLI created no longer sends the merchant outside the app
  (`tax-document/0009`).
- Since `tax-document/0017` a refund's corrective document is offered here
  on its refund detail after the same two waits, counted per refund.
- Since `tax-document/0031` the press issues under the number the owner
  reserved when there is one, and reserves from this device's series only
  when there is none.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > issue here is refused before the 10 minutes and issues with this device's series after them`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > the 10 minutes count from the last thing staff gave when that is later than the settlement`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > an input written before its moment was kept keeps its rates and its device as owner, and its 10 minutes count from the settlement`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > two presses on one device for one payment leave one document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > offers nothing and marks nothing in the first minute after a device saw a rest payment become possible, and the rest's owner issues it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > offers nothing in the first minute after the earlier document syncs, though a device that was offline issued it two hours ago`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > offers nothing in the first minute after the identity got its IČO back, though the device saw the document possible before`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > the owner offers issue here after the 10 minutes when its job did not issue, and its press beside its job leaves one document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > a payment the CLI created is offered to issue here after the 10 minutes`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: another device issues at staff's press > a device started an hour after the settlement offers issue here a minute after it saw the payment, and not before`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a device that does not own a document never issues it, also an hour after the settlement`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > the owner could issue a due document from its settlement, or from the moment staff last gave something for it when that came later`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > issueHereFrom > is 10 minutes after the owner could issue, and at least a minute after this device saw the document due`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > issueHereFrom > is never while this device has not seen the document due`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > offersIssueHere > offers from the moment on, and never without one`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says from when this device offers to issue it here, once it saw it due`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > deriveIssueHereFromByPayment > gives every due payment this device saw the moment it offers to issue it here, and no other payment`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentMarksAt > marks a payment its owner has not issued once issue here is offered, beside the other marks`
- `packages/core/src/modules/tax-document/tax-document-seen-due.test.ts > createSeenDueDocumentsStore > keeps the moment a document was first seen due and forgets one that is no longer due`
- `packages/core/src/modules/tax-document/tax-document-seen-due.test.ts > createSeenDueDocumentsStore > tells its listeners when what it saw changes, and keeps its snapshot otherwise`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says which device has not issued a document once it can be issued here, and never sends it outside the app`
- `packages/app-shared/src/payment-documents.test.ts > pressBehindPermission > acts behind the permission it is given, asking it for the press's own action`
- `packages/app-shared/src/payment-documents.test.ts > pressBehindPermission > a device without the permission does not act`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > offers to issue here 10 minutes after the settlement, naming the device that has not issued, and not before`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > offers nothing on a device that has not seen the document due yet`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDocumentMark > marks a payment whose document waits, one with two documents and one its owner has not issued, and no other`
