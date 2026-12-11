# 0008 The issuing job watches a trigger

Status: accepted
Date: 2026-12-03

## Context

A document is owed within 15 days of the supply (ZDPH § 28 odst. 8), and a
guest who wants it wants it at the table, so the job that issues it must
react at once to whatever makes a document possible: a claim, staff
confirming a canceled payment, another payment's document, a value of the
business identity coming back.

Evolu re-runs a subscribed query on every change to a table it reads. The
query of what is due reads every undocumented payment with its claims, its
frozen lines and the documents of its bill. The EET job met the same cost
and watches a cheap trigger instead (`eet/0013`).

A sync can bring a change whose timestamp is older than the latest one, so
a trigger that watches only the latest `updatedAt` misses it.

## Decision

- The job subscribes to one query, `taxDocumentTriggerQuery`, and to nothing
  else. The query has a row while the documents switch is on or the account
  holds a document, and no row otherwise.
- The row holds the business identity by its values, the country, the
  VAT-payer flag and the account's currency, the count and the latest
  `updatedAt` of the claims, the count of the documents, and the count and
  the latest moment of the payments staff confirmed paid.
- When the row moves, and once when the job starts, the job runs one pass
  in a queue that never runs two at once (`issueDueTaxDocuments`):
  1. It stops unless the account issues documents (`issuesDocuments`).
  2. It reads one query of every CZK payment without a document that has a
     claim or a confirmation since the documents moment, each with its
     claims, its frozen lines and the documents of its bill
     (`undocumentedPaymentsFactsQuery`).
  3. It derives each payment's state and issues those that are due and
     owned by this device (`tax-document/0003`). `issueTaxDocument` reads
     the payment again inside the lock of `tax-document/0004`.
- The job also runs that pass every 5 minutes, as a net for a change the
  trigger did not move with.
- The payment history's marks and the Business page's count of waiting
  documents read the same queries once per change of the trigger
  (`loadDocumentsOverview`, `useDocumentsOverview`). No screen subscribes to
  them.
- Every later change that adds something a document depends on adds it to
  the trigger.

## Alternatives considered

- **Subscribing to the query of what is due.** Every change to a payment,
  a claim, a frozen line or an item would re-run the heaviest query of the
  feature, which is what `eet/0013` moved away from.
- **A trigger row only while the account issues documents**, the full rule
  with the complete identity, as the design first worded it. The rule would
  live a second time in SQL. The row instead follows the switch alone, and
  the pass applies the rule in its one place.
- **The identity read by its `updatedAt`.** A synced edit with an older
  timestamp would not move the trigger.

## Consequences

- An account that never switched documents on and holds no document pays
  for nothing: the trigger has no row and the pass stops at its first step.
- A payment whose document waits with no way out stays in the query of
  step 2 and is derived again on every pass.
- A document can be late by up to 5 minutes where only the periodic look
  finds it.
- Since `tax-document/0017` the count and latest change of refunds move the
  trigger, and the job looks for corrective documents also after documents
  were switched off, while the account holds a document.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > subscribes to the trigger and to no other query`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > issues at its periodic look when no subscription told it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > has a row only while the documents switch is on or the account holds a document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > moves with an identity edit synced with a timestamp older than the latest change`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > waits while another device's edit left the IČO empty, and issues once it is back`
- `packages/core/src/modules/tax-document/tax-document-query-plans.test.ts > the reads of one payment, document or refund, the issuing job's trigger and what waits for a document seek the history, never walk it`
