# 0033 The screen of waiting sales lists every sale for EET, page by page

Status: superseded by eet/0034
Date: 2026-12-30

## Context

eet/0028 gave the sales waiting for EET a screen of their own,
`/settings/eet/pending`, which listed those alone. Once EET confirmed a sale
it left the screen, and the merchant could see that it was reported only on
its payment's detail, or in the EET log, which holds the requests one device
sent (eet/0017). The owner asked on 2026-12-30 for the screen to hold every
sale, loading on as Activity does.

## Decision

Everything eet/0030 decided holds, and what it kept of eet/0028, but what
the screen lists:

- **Every sale and reversal for EET**, newest first, whatever its state:
  confirmed, waiting, rejected, a trial's, or one EET never takes. They load
  page by page as the list scrolls (`eetReportsPageQuery`). A day that may go
  on on the next page shows no count or total until it is whole.
- **Chips filter those still waiting**, and of them the overdue and the
  rejected ones, each with its count. They are read whole, not from the
  loaded pages, so a waiting sale is never hidden below a page. All has no
  count, which would read the whole history. The chosen one stays when a sale
  opens and closes; choosing another beside an open sale closes the sale.
- **Only a waiting row asks for attention**; every other state is muted text.
- **A row's last attempt** has its date too when it fell on another day than
  the sale, and an attempt whose result was never recorded says it has no
  answer yet, also when another device sent it.
- The status block of the EET page opens the screen on the waiting ones
  (`?filter=waiting`), the page's row on all of them. The row shows no
  count: it opens every sale, so the number of the waiting ones beside it
  misled. The status block and the screen's chips say how many wait.
- **A row opens the sale or reversal itself**, not its payment: its state with
  the POK and when EET took it, what it reported (amount, time, number, EIČ,
  establishment, cash register), the last request and response exactly as
  they went, and every request that carried it. The payment is a link there.
  A wide window draws it in a panel right of the list, as Activity does
  (navigation/0020), instead of a dialog over it.
- **The payment's detail opens it too**: each EET row of its facts
  (design/0009) is a link to that sale, for those who may open the EET
  settings; for others it stays a plain row, as its movement does. A
  refund's detail links to its reversal the same way.
- The request and the response come from the EET log, so they show only on the
  device that sent them unless the log syncs (eet/0017). When the last one is
  not in this device's log, sent by another device or before the log existed,
  the detail says so instead and lists the requests it has. The POK and the
  reported data sync with the sale.

## Alternatives considered

The payment's detail, as eet/0028 opened: it keeps a confirmed sale's EET
data folded under Technical details (design/0009), and mixes a sale with its
payment's other sales and reversals.

The EET log, which already lists every request page by page: it is a record
of messages, several to a sale that had to be sent again, and without sync
it holds one device's only.

A page query per filter: the waiting ones are already read whole for their
counts.

## Consequences

`eetSale` and `eetReversal` get an index on `saleAt`, so a page costs its own
length whatever the history's. The screen moves to `/settings/eet/sales`, as
`pending` no longer says what it holds.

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
- `packages/core/src/modules/eet/eet-queries.test.ts > eetReportsPageQuery (eet/0033) > lists sales and reversals of every state together, newest first, up to its limit`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetReportsPageQuery (eet/0033) > sorts nothing: each half walks its own index and the limit stops both`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > lists every state newest first, a confirmed one by its confirmation whatever its last refusal`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > filters what still waits, the overdue and the rejected ones, leaving out what EET never takes`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > opens on the filter the address asks for, on everything otherwise`
- `apps/native-app/src/core/master-pane.test.ts > the sales for EET (eet/0033) > draws them over the whole window, and beside a sale's fixed panel once one is open`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > names the last attempt, one that never ended among them`
- `apps/native-app/src/features/activity/eet-reports.test.ts > the screen of sales for EET (eet/0033) > says when the last request is not in the log`
