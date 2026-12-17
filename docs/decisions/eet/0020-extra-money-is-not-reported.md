# 0020 Extra money is not reported

Status: accepted
Date: 2026-12-16

## Context

`eet/0012` reported everything a payment's claims brought beyond the
settlements its sales report as extra money sales. EET now reports only
payments that get a document (`eet/0019`), and a payment's document covers
its settlement, not money that arrived on top of it. The product owner
decided on 2026-12-16 that extra money gets no document and no EET report.

## Decision

- No extra money sale is created any more. A payment's sale reports one
  settlement, as `eet/0012` had it: the first one the device creating it
  sees, capped at the payment amount, or for cash the cash received, less a
  tip that belongs to employees, keyed by the payment and that settlement.
  Two devices that settle one payment while cut off from sync still create
  one sale each.
- Extra money sales already recorded stay: they are delivered until
  confirmed, shown and counted as before.
- A refund is still reversed up to what the payment's sales reported,
  extra money sales included (`eet/0011`). A refund of goods first returns
  the money no sale reported, so returning it reverses nothing
  (`eet/0024`).

## Alternatives considered

- **Keeping extra money sales.** They report money no document covers,
  against the rule that EET reports documents.

## Consequences

- A payment settled twice, a transfer larger than the payment and the rest
  of a split are reported only as far as the payment's sale goes. Money
  above it stays outside EET unless the merchant records it as a sale of
  its own.
- Closings still count extra money (`closing/0010`); only its EET sale is
  gone.

## Enforced by

- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > reports a payment settled twice as its sale alone`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > reports one transfer above the payment as the payment's amount`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > reports only what a short first settlement brought`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > reports a payment two devices settled while cut off from sync as one sale each`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > delivers an extra sale an earlier version recorded, from its own device`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > returning the duplicate leaves the real sale reported`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > returning everything reverses the sale and the extra money`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > reverses a refund of unreported extra money only up to what was reported`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > sends the reversal only once the extra sale is confirmed`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > creates one record when two devices see the same payment`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > freezes the sale data of a payment`
- `packages/core/src/modules/eet/eet-utils.test.ts > createEetSaleId > derives the same id for the same settlement of a payment on every device`
- `apps/web-app/e2e/eet.spec.ts > a payment settled twice reports only its sale, and a refund of the extra money reverses it from that sale`
