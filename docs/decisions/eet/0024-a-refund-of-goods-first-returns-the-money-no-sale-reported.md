# 0024 A refund of goods first returns the money no sale reported

Status: accepted
Date: 2026-12-17

## Context

`eet/0011` reversed a refund of goods by its whole amount, capped at what
the payment's sales reported minus earlier reversals. Since `eet/0020` a
payment's sale reports one settlement, and money its claims bring beyond it
(a payment settled twice, a transfer larger than the payment, the rest of a
split) gets no sale. Two devices that settle one payment while cut off from
sync report the second settlement only when its device created its sale
before the other's synced. A refund of that unreported money then reversed
reported money: a 250.00 payment paid in cash and again by card reported
250.00, and returning the card payment sent −250.00, leaving EET at 0.00
while the business kept 250.00. EET 2.0 has no storno message, only a
negative sale that cannot be linked to the original (GFŘ seminar for
developers, slides 17 and 58), and a tip that belongs to employees is not
part of the reported sale (`eet/0005`).

## Decision

- A refund of a payment with a supported sale becomes at most one reversal,
  sent as a negative sale at the moment of the refund, as `eet/0011` had
  it.
- A refund of goods first returns the goods money no sale reported: the
  goods money the payment's settlements brought (`deriveRefundableAmount`,
  everything but the tip) less what its supported sales report without
  their reported tips. Only what the payment's refunds of goods hand back
  beyond it is reversed, counted over all of them, so the order in which
  their reversals are created does not change the total
  (`deriveEetReversalAmount`).
- A tip refund reverses the tip the payment's sale reports, as before: the
  whole tip while tips belong to the business, nothing while they belong
  to employees, nothing for a sale created before it recorded this.
- Both are capped at what the payment's sales reported minus earlier
  reversals that can be sent, so a refund with nothing to reverse gets no
  reversal. A reversal waits until every sale of its payment is confirmed.

## Alternatives considered

- **Reversing the whole refund, as `eet/0011`.** It takes EET below the
  money the business kept whenever a refund returns unreported money.
- **Reversing by the settlement the refund returns.** A refund does not
  name the settlement it returns: `refund.accountTransactionId`
  (`refund/0016`) is the money movement the refund made.
- **Reporting the unreported settlement instead.** `eet/0020` decided extra
  money gets no document and no sale.

## Consequences

- A refund of only unreported money sends nothing and stays a candidate.
  If the sale of a settlement another device took syncs later, the refund
  is reversed then.
- A reversal created before the unreported settlement synced to the
  refunding device reverses reported money and stays: what is sent is not
  taken back.
- The tip refund of a sale created before the reported tip was recorded
  sends no storno, which errs toward reporting more than was sold. A
  reversal created while EET is off, or in another environment or for
  another taxpayer than its sale, is never sent and is listed among the
  unconfirmed sales in the EET settings.

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > reverses nothing for a refund of the money no sale reported`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > reverses what a refund returns beyond the unreported money`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > reverses a second refund once the first used up the unreported money`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > leaves to a later refund what an earlier one's reversal took`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > reverses a refund of a payment reported in full as before`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetReversalAmount > leaves a tip refund to the reported tip alone`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > returning the second payment of a payment settled twice reverses nothing, and returning the rest reverses the sale`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reverses a refund of money above the goods, which no corrective document corrects, under the refund's id`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > reverses $name`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > caps later refunds at what the sale has left`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > caps refunds at what every sale of the payment reports, whichever sale they name`
- `packages/core/src/modules/eet/eet-actions.test.ts > deliverEetReversal > sends the negative amount at the moment of the refund`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals > sends a reversal only once its sale is confirmed`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals > reverses a refund recorded before its sale was created`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > returning the duplicate leaves the real sale reported`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > returning everything reverses the sale and the extra money`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > sends the reversal only once the extra sale is confirmed`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > marks a reversal unsupported while EET is off`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > never sends a reversal once EET runs in another environment`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > never sends a reversal once EET reports for another taxpayer`
- `packages/core/src/modules/eet/eet-queries.test.ts > unconfirmedEetReversalsQuery > lists a reversal until it is confirmed, also one never sent`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > fixes the tip it reports`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > reverses no tip refund of a tip that belonged to employees`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > reverses the tip refund of a tip that belonged to the business`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > reverses no tip refund of a sale that recorded no reported tip`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > reverses a refund of unreported extra money only up to what was reported`
- `apps/web-app/e2e/eet.spec.ts > a refunded tip reaches EET only while tips belong to the business`
