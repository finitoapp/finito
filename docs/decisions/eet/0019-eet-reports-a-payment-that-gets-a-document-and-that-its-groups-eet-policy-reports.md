# 0019 EET reports a payment that gets a document and that its group's EET policy reports

Status: accepted
Date: 2026-12-16

## Context

`eet/0001` reported every payment settled while EET was on. Documents now
follow a policy per method group (`tax-document/0027`), and the product
owner decided on 2026-12-16 that EET reports only payments that get a
document, with a policy of its own per group, since a documented payment
can still fall outside EET. A document can wait for a long time after the
decision to issue it: for a buyer, for a rate, for staff to name the items.
A sale must still be recorded at the latest when its money is received
(GFŘ seminar for developers, slide 17).

## Decision

- A payment's sale is created once both hold:
  - it gets a document: it holds a standing document already, or its
    document decision is to issue (`paymentDocumentDecision`: an "always"
    in force at its settlement, or staff's `issue: "yes"`), and
  - its EET decision is to report (`eetDecision` over the EET policy's
    changes, `tax-document/0027`: an "always" in force at its settlement,
    or staff's `eet: "yes"`).
- Both policies are the ones in force when the payment settled: a policy
  saved later, before the sale is created, changes nothing for it.
- The sale waits for the decision, not for the issued document: a document
  still waiting for a buyer or a rate does not hold EET back.
- An undecided payment (document or EET still asked) gets no sale yet; it
  becomes due when the answer arrives. A declined one, or one whose group
  EET skips, gets none.
- EET reports documents: while documents are off, before their moment, or
  for a payment in another currency, no payment is reported.
- Everything else of `eet/0001` holds: one sale per payment, not per bill,
  for a payment first settled while EET is on, and none for a payment with
  no device.
- The recording device's 10 minutes of priority (`eet/0009`) count from
  the latest of the settlement, the issue answer's `givenAt` (while `issue`
  was answered) and an EET answer's own `eetGivenAt`
  (`getEetSaleStartsAt`), so a device that answered late still reports
  first.
- The app asks EET only for a payment EET counts (`eetCoversPayment`: its
  first claim came while EET was on), as the job reads it.
- A document issued by hand long after its settlement is reported then,
  with its settlement's date and time.
- `eetPaymentsToReportQuery` stays the SQL candidate set, with whether each
  payment holds a standing document (an index seek per payment); the job
  filters it by the two decisions (`eetReportsPayment`). The creation
  trigger (`eet/0013`) also moves with the document answers, the policy
  changes and the documents switch.

## Alternatives considered

- **Waiting for the issued document.** A document waiting for a buyer or a
  rate would hold the sale back past the moment its money was received.
- **Reporting every payment, as before.** It would report payments the
  merchant decided get no document, which the product owner rejected.
- **A separate EET input table.** The EET answer means nothing without the
  document answer, and one row written in one batch keeps them together
  (`tax-document/0028`).

## Consequences

- A payment nobody answers is not reported until someone does. A sale
  answered more than 48 hours after its settlement is sent past the
  deadline (`eet/0003`).
- A declined payment stays among the candidates the job reads on every
  pass, so the job's work grows with the declined payments since EET was
  enabled.
- An account that enabled EET before this has no EET policy, which asks,
  so its payments wait for an answer until the policy is chosen; a payment
  settled before it was chosen keeps waiting for one. Since eet/0032 a missing EET policy reports instead.
- Payky devices show no question, so a Payky-only account with EET on
  reports nothing until a Finito device answers or the policies are set.
- The sale's delivery still counts its priority from the sale's `saleAt`,
  so another device may send a late sale as a repeat as soon as it syncs.
- Since `eet/0022` the sale also waits for its document's reserved number,
  which is its pořadové číslo.

## Enforced by

- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports no payment whose document is undecided or declined`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports no payment of a group that never gets a document`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports no payment of a group whose EET policy is never`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > waits for staff's EET answer while EET's policy asks, and reports on a yes`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > takes staff's EET answer for a payment whose document was already issued by itself: a yes reports it, a no does not`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a payment answered yes while its document still waits for a rate`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports nothing while documents are off`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a payment declined first and issued later with its settlement's date`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > never reports a euro payment, which gets no document`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: takeover > counts the recording device's priority from staff's answer when it came later`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > reports each payment of a bill paid in two payments`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > reports a keypad Lightning payment without a bill`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > never reports a payment settled before EET was enabled`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > never reports a payment settled while EET was disabled`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > never reports a payment with no device`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > refunding the second payment of an overpaid bill reverses only its sale`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a payment by the policies in force at its settlement, whatever is saved before its sale is created`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a payment that holds a document though a later answer from another device said no`
- `packages/core/src/modules/eet/eet-utils.test.ts > eetCoversPayment > covers a payment whose first claim came while EET was on`
- `apps/native-app/src/features/shared/document-question.test.ts > documentQuestionOf > EET asks nothing while off, for a payment first claimed before it was enabled, or once reported`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetSaleStartsAt > starts at staff's answer when it came after the settlement`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetSaleStartsAt > starts at the settlement without an answer or before it`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetCreationTriggerQuery > moves with a document answer and with both policies and the documents switch`
