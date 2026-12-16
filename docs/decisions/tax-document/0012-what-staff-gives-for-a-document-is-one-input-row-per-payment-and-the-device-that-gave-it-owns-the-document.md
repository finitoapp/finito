# 0012 What staff gives for a document is one input row per payment, and the device that gave it owns the document

Status: accepted
Date: 2026-12-04

## Context

A VAT payer's document waits while one of its lines has no VAT rate
(`tax-document/0005`). `catalog/0016` keeps new sales from producing such
a line, but a bill opened before documents were on, an older app on
another device and the CLI still can. Only staff knows the rate such a
line was sold at. The document is owed within 15 days of the supply (ZDPH
§ 28 odst. 8).

Devices of one account write offline and sync through Evolu, where the
last write of a column wins. A document has one owner, the only device
that issues it by itself (`tax-document/0003`). The device that settled a
payment can be a till far away or a waiter's phone in a pocket, while staff
gives the rate on whichever device is at hand.

## Decision

- The payment detail of a document that waits for a line's rate offers to
  choose it, behind the `confirm` permission, on every device of the
  account. Staff answers the same rate prompt the till asks at sale, once
  per line without a rate (`chooseLineRates`). The bill and the catalog
  stay as they are.
- What staff gives for a document is one row of the synced
  `taxDocumentInput` table per payment, its id derived from the payment
  (`createTaxDocumentInputId`). One JSON column holds the device that gave
  it and what it gave: the rate of each line, matched by the line's `item`
  id, the keypad line by none (`TaxDocumentInputSchema`). Last write wins
  keeps one device's whole input under that device's id, never one
  device's rates under another device's id.
- Every version writes `deviceId` and `lineRates` in this shape and keeps
  every key it does not know, so what a newer version adds to the row
  survives a rewrite by an older one. A row a version cannot read is never
  rewritten by it: giving a rate over such a row writes nothing.
- A rate staff gave fills only a line without one (`withGivenRates`). The
  document holds it at the rate's percentage and name at issue, as it holds
  every other line.
- The owner (`documentOwner`):

  | The document waited for | Its owner |
  |---|---|
  | nothing | the device that recorded the settling claim, and for money the app matched on its own the device that created the payment (`tax-document/0003`) |
  | something staff gave | the device on which staff last gave it |

- The giving device writes the input inside the lock of
  `tax-document/0004`, and when the rates were the last thing missing it
  writes the document in the same batch (`giveLineRates`). A device that
  receives the input before the document sees another owner and issues
  nothing. When something else still holds the document, the giving device
  issues it once nothing does.
- The issuing job's trigger counts the input rows and reads their latest
  `updatedAt` (`tax-document/0008`). A new input row, and a rewrite newer
  than every other input row, move the job and the payment history's mark
  at once. A rewrite that syncs with a timestamp older than another input
  row's waits for the job's periodic look, the net `tax-document/0008`
  keeps for every change the trigger does not move with.

## Alternatives considered

- **The rate written onto the bill's line or the catalog item.** The
  line's item row is a snapshot other bills share, and the catalog item
  is the merchant's setting for later sales. The rate staff gives for one
  document belongs to that document.
- **The settling device keeps the document and issues once the input
  reaches it.** It may stay away for hours, while the device where staff
  gave the rate is at hand and can issue at once.
- **One column per kind of input, or the device in a column of its own.**
  Two devices giving at once could leave one device's rates under the other
  device's id, which would then own a document it never completed.
- **A form of its own on the payment detail.** The till already asks for
  a line's rate with a prompt in both apps. The same question keeps the
  same dialog.

## Consequences

- Two devices that give an input for one payment at the same moment,
  unseen by each other, each see themselves as the owner and can each
  issue. That takes two people acting on one payment while their devices
  cannot see each other, and ends as two documents of one payment
  (`tax-document/0002`).
- A document that waits for a rate no longer says it must be issued
  outside the app (`tax-document/0009`).
- A document that waits for the identity names the identity first
  (`draftDocument`), so the rate prompt shows once the identity is
  complete. Rates given before another device emptied a value of the
  identity are kept, and the giving device issues once the value is back.
- Since `tax-document/0013` every version from that record on also writes
  `givenAt`, the moment staff gave the input, from which another device
  counts the 10 minutes before it offers to issue the document. An input
  written before has none and counts from the settlement.
- Since `tax-document/0016` the row also holds the buyer of a payment above
  10 000 Kč, or the choice to issue without one, under `buyer`, optional on
  read like `givenAt`, and a save over a row this version cannot read says
  that the document was started in a newer version of the app.
- Since `tax-document/0019` the row also holds the items staff named for a
  payment of part of a bill or for short money, under `namedItems`,
  optional on read like `buyer`, and a save of the items replaces them
  whole.
- Since `tax-document/0028` the row also holds staff's answers whether the
  payment gets a document and whether it is reported to EET, under `issue`
  and `eet`, optional on read like `buyer`.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > documentOwner > is the device on which staff last gave what the document waited for`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > withGivenRates > gives a line without a rate the rate staff gave and keeps the rate a line was sold at`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > withGivenRates > gives a keypad sale without a rate the rate staff gave`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > takes the rate staff gave for a line without one, and the device that gave it owns the document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > the device where staff gives the rate issues the document at once with it, and the bill and the catalog stay as they are`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > a device that holds another device's rates without its document issues nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > rates given while the identity lacks its IČO are issued by the giving device once it is back, and the settling device issues none`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > of two devices that give rates at once, one device's whole input stands and that device issues`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > rates given over an input a newer app wrote keep what this app does not know`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > rates given over an input this app cannot read leave it as it was and issue nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > the device named in rates that arrive by sync issues the document as they arrive`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > moves when a document input arrives by sync, also with a timestamp older than the latest change`
- `packages/app-shared/src/payment-documents.test.ts > chooseLineRates > asks the rate of each line without one, behind the confirm permission`
- `packages/app-shared/src/payment-documents.test.ts > chooseLineRates > a device without the permission is asked for no rate and gives none`
- `packages/app-shared/src/payment-documents.test.ts > chooseLineRates > gives no rate when staff cancels the question of one line`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > names the lines a document waits for a rate on, and never sends it outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > names the line without a rate and offers to choose its rate, never outside the app`
- `apps/web-app/e2e/tax-document.spec.ts > a manual amount without a VAT rate waits until staff gives its rate on the payment detail, and the document lists it at that rate`
