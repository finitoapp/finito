# 0048 A transfer EET holds twice is refunded, not merged

Status: accepted
Date: 2026-12-29

## Context

Two devices cut off from each other can each settle one payment by the same
transfer: the bank's sync finds it on the device that created the payment,
staff confirm it on the other. Each issues a document and sends EET a sale of
its own (tax-document/0003, eet/0020). "It's the same transfer"
(payment/0047) then took the excess away and left both sales in EET, which
only a refund reverses (eet/0007).

## Decision

- **Finito offers no merge when EET takes more than one sale of the payment**
  (`isPaymentReportedTwice`), in the alert or in the detail's menu.
- The alert says that EET has both and leads to the refund instead. The
  refund of the excess reverses the second sale; when the customer paid once
  it is recorded as made outside the app and nothing is sent to them. After
  it, marking the payment as resolved comes first.

## Alternatives considered

- **Merging and reversing the second sale by itself.** A reversal belongs to a
  refund (eet/0007); one without it would need a record of its own for a case
  this rare.
- **Only warning in the merge's dialog.** Whoever went on would leave the
  revenue in EET twice, and a refund made later would correct the sale's
  document.

## Consequences

- The payment keeps both transfers and a refund of one: its money is right,
  and its history says how it came about.
- The payment's two documents are settled as before: the detail offers to
  cancel one (tax-document/0018).
- A sale another device sent that arrives after the merge stays in EET.

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > isPaymentReportedTwice: two sales EET takes, not one beside a sale it never takes`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > refunding the excess of a transfer two cut off devices each documented and reported reverses one sale and corrects no document`
