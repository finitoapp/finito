# 0030 The EET status says nothing is reported while documents are off

Status: superseded by eet/0033
Date: 2026-12-20

## Context

EET reports only payments that get a document (eet/0019), and EET may stay
on while documents are off, which warns instead of refusing (eet/0021).
Under eet/0028 the EET page warned of it in an alert above the EET policy,
while its status block at the top said "All set", reporting being on. The
page said both that all was ready and that nothing was reported.

## Decision

Everything eet/0028 decided holds, but its list of states gains one,
between the sales EET has not confirmed and a failed verification:

3. **Reporting is on but documents are off**: nothing is reported. The
   block's action opens Receipts, where documents are switched on.

It takes the place of the calm "Reporting is on" block, and of every less
urgent state, which all assume that something is reported. The warning
above the EET policy is gone; Receipts keeps its own (eet/0021).

## Alternatives considered

Keeping the warning by the policy and leaving the status calm: the top of
the page is what the merchant reads first, and it said the opposite.

## Consequences

A merchant who switches documents off sees the EET page's status turn to a
warning at once, and back once documents are on again.

## Enforced by

- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says nothing is reported while documents are off, never that all is ready`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > shows the most urgent state alone`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says all is ready in a calm state, and nothing before setup`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > counts the sales still waiting for EET, also while reporting is off`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > turns warning $code into the $fix fix`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > offers the certificate first, then the number, then the clock`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > takes a verification that got no answer for no verdict`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > forgets a verification of a DIČ or a number no longer stored`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetVerificationFailure > does not take a refusal before production opened for a failure`
- `packages/core/src/modules/eet/eet-attempt-queries.test.ts > EET log queries > read the latest verification message that ended, past the sales sent after it`
- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > turns reporting on without asking EET`
- `apps/native-app/src/features/activity/eet-pending-sales.test.ts > the screen of sales waiting for EET (eet/0028) > lists only what still waits, newest first, sales and reversals together`
- `apps/native-app/src/features/activity/eet-pending-sales.test.ts > the screen of sales waiting for EET (eet/0028) > filters the overdue and the rejected ones and counts each filter`
- `apps/native-app/src/core/master-pane.test.ts > the sales waiting for EET (eet/0028) > draws them over the whole window and a payment in a dialog over them`
