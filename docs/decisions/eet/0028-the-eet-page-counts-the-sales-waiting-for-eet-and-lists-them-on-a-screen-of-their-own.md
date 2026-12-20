# 0028 The EET page counts the sales waiting for EET and lists them on a screen of their own

Status: superseded by eet/0030
Date: 2026-12-19

## Context

eet/0026 gave Finito's EET settings page one status block and listed the
sales EET has not confirmed under it, whichever block showed. The list has
no limit: a day without internet, or EET down, puts tens or hundreds of
rows between the status and the settings the merchant came to change (the
switch, the establishment number, the certificate). Nothing on those rows
is set: the sales go out again on their own (eet/0003). The merchant needs
to know that some wait and how many, and goes through them one by one only
rarely. The owner reviewed mockups ("EET – nepotvrzené tržby jinde",
2026-12-19) of three places for the list — a screen of its own, a tab of the
EET log, a filter of Activity — and chose the first, with a wide window's
view like Activity's.

## Decision

Everything eet/0026 decided holds, but the list:

The page shows at most one status block, with at most one action, the most
urgent state first (`deriveEetOverviewStatus`):

1. **The certificate expired** while reporting is on: sales are not reported.
2. **Sales or reversals EET has not confirmed**, whether reporting is on or
   not, since they still go out. One EET never takes (`unsupportedReason`,
   such as a sale made before production opened) is not waiting
   (`isWaitingForEet`). The block's action opens them.
3. **The latest verification failed** while reporting is on, with the one
   fix it asks for (`deriveEetVerificationFailure`): the DIČ in the
   certificate is not the business's (warning 1), the establishment number
   looks unusual (warning 6, eet/0015), the clock is off (warnings 4 and 5),
   or anything else in EET's own words, a refusal included. Of several, the
   certificate comes first, then the number, then the clock. Where nothing
   in the app fixes it (the clock, anything else) the block's action sends
   the verification again, so a fixed cause clears it. A verification
   that got no answer (a network error, a timeout) is no verdict on the
   settings and shows nothing; neither does one of a DIČ or a number no
   longer stored, nor a refusal by production before it opened (eet/0018).
4. **Reporting runs in the sandbox** (eet/0004), with a way to the
   merchant's own certificate.
5. **The certificate expires within 21 days** while reporting is on.

Otherwise it says that all is ready, in a calm block with no action:

6. **Reporting is on**: sales are reported, or, before production opens
   (eet/0018), from which day they will be; the switch then leaves that day
   out of its own description.
7. **Set up but off**: the certificate and the establishment number are in
   place and the switch below is all that is left.

Not set up, the page shows no block: the empty rows say what is missing.

Switching reporting on never waits for the verification message. The switch
turns on at once and the verification goes out after it; its result shows
as the status above once it ends. The latest verification is read from the
EET log (`latestEetVerificationQuery`, eet/0017).

**The waiting sales are not listed on the page.** They have a screen of their
own, `/settings/eet/pending`, which the status block of state 2 opens, and
which a row of the page's list beside the log opens too. The row is
always there with their count, so the merchant sees that nothing waits,
and the waiting ones stay a press away while a more urgent block shows. The screen lists the waiting sales and reversals only, newest first,
each day a card under its tab with the day's count and total, as Activity
does (navigation/0021): a row's time, its bill and table, its method, its
amount (a reversal's negative), its document number, the last attempt to
send it and its state. Chips filter the overdue (48 hours after the sale)
and the rejected ones. A row opens its payment's detail. A wide window
draws the screen over the whole window beside the rail, as the catalog
editor (navigation/0014), and the payment in a dialog over it.

## Alternatives considered

The list as eet/0026 left it: it buries the settings the page is for.

A tab of the EET log: the log is a technical record kept on each device
(eet/0017), the waiting sales sync to every device; the merchant would have
to learn why a sale belongs in a log.

A filter "Waiting for EET" in Activity's sales: a new filter and query over
the whole history, and Activity's rows say only what staff act on
(navigation/0021).

The number of attempts on a row: it lives in the EET log alone, read on the
device that sent them, which the page does not read (eet/0017).

## Consequences

The page keeps its settings in view however many sales wait. The waiting
sales are one press further, which they are rarely needed for. A sale
waiting on a device that does not report shows the same on every device,
since the sales sync. Payky's web settings keep listing them in a card.

## Enforced by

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
