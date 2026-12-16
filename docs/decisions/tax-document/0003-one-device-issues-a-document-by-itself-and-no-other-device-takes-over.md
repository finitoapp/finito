# 0003 One device issues a document by itself, and no other device takes over

Status: accepted
Date: 2026-12-03

## Context

Every device of an account runs the same background jobs and sees the same
settled payment. A document needs exactly one of them to issue it: two
devices that issue are two documents, and each one that states VAT owes it
(ZDPH § 108 odst. 4 písm. g)). The document is owed within 15 days (§ 28
odst. 8), so there is time for the right device to come back.

EET already settles who owns a payment: the device that recorded the
settling claim reports it, and another device takes over after 10 minutes
(`eet/0009`). That takeover is safe for EET, which treats the same message
body as the same sale. A document has no such arbiter.

A document can become possible long after its settlement: a rest payment
waits until the bill's earlier payment has its document, and a payment
waits while the identity misses a value.

## Decision

- Every document has one **owner**, the only device that issues it by
  itself: the device that recorded the claim that settled the payment, and
  for money the app matched on its own (a claim with no device) the device
  that created the payment (`documentOwner`).
- The owner issues whenever the document becomes possible, however late.
- No other device ever issues by itself, also when the owner stays away.
- The CLI issues nothing: the job is one of `appBackgroundJobs` and not of
  `cliBackgroundJobs`. A transfer the CLI matched belongs to the device that
  created the payment. A payment the CLI itself created, settled by a claim
  with no device, has no owner and gets no document.
- The payment detail of a payment without a document says which device
  issues it, or that no device does (`tax-document/0009`), so a document its
  owner has not issued is never silent.

## Alternatives considered

- **Automatic takeover in a fixed order, a minute apart.** Tried in the
  first two drafts. Each review found another ordinary way for two online
  devices to issue, since a document can become possible when every device
  is long past its minute.
- **Issuing whenever staff opens a payment.** Two devices opening one
  payment would both issue, with no sign that another device owns it.

## Consequences

- A device that is gone leaves the documents it owned unissued. Only a
  document the owner had not issued when it went is missing, since the
  owner issues as soon as it can. `another-device-issues-on-request` adds
  the one arbiter this store has, a person's press on another device.
- A payment the CLI created has no document, and the merchant issues it
  outside the app.
- Two offline devices that each settled one payment are each its owner and
  can both issue (`tax-document/0002`).
- Since `tax-document/0012` a document that waited for something staff
  gave is owned by the device on which staff last gave it.
- Since `tax-document/0013` staff can issue a document its owner has not
  issued on any device, at a press and after two waits, and a payment the
  CLI created waits for that press instead of going outside the app.
- Since `tax-document/0017` the device that recorded a refund owns its
  corrective document, and a refund without a device waits for the press of
  `tax-document/0013`.
- Since `tax-document/0027` a payment gets a document by itself only when
  its group's policy says always, and since `tax-document/0028` the device
  where staff answers that it gets one owns it.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > documentOwner > is the device that recorded the settling claim`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > documentOwner > is the device that created the payment for money the app matched on its own`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > documentOwner > is no device for a payment the CLI created and matched`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > the device that created the payment issues for a transfer the app matched`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a device that does not own a document never issues it, also an hour after the settlement`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a rest payment whose earlier payment gets its document later is issued by the rest's owner alone`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > no device issues for a payment the CLI created`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > is the job the app runs, and the CLI does not`
- `packages/core/src/background-jobs/background-jobs.test.ts > background job groups > keeps the tax document job out of the CLI, which issues no document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > without a document says which device issues it, or that none does`
