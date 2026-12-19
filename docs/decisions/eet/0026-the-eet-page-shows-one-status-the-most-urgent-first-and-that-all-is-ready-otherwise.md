# 0026 The EET page shows one status, the most urgent first, and that all is ready otherwise

Status: superseded by eet/0028
Date: 2026-12-17

## Context

The EET settings page (eet/0025) has room for one message above the settings.
Several things can need the merchant at once: an expired certificate, sales
EET has not confirmed, a verification message that came back with a warning
or a refusal, reporting running in the sandbox, a certificate about to
expire. A page that shows a block for every state at once teaches the
merchant to stop reading it; a page that shows nothing once all is well
leaves them unsure whether it is.

The verification message, which EET answers without recording a sale, used
to be the step before the wizard's switch. EET never blocks checkout
(eet/0002), and before production opens a verification there always fails
(eet/0018).

## Decision

The page shows at most one status block, with at most one action, the most
urgent state first (`deriveEetOverviewStatus`):

1. **The certificate expired** while reporting is on: sales are not reported.
2. **Sales or reversals EET has not confirmed**, whether reporting is on or
   not, since they still go out. One EET never takes (`unsupportedReason`,
   such as a sale made before production opened) is not waiting.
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

Not set up, the page shows no block: the empty rows say what is missing. The sales EET has not confirmed are listed under
whichever block shows, the first one's included.

Switching reporting on never waits for the verification message. The switch
turns on at once and the verification goes out after it; its result shows
as the status above once it ends. The latest verification is read from the
EET log (`latestEetVerificationQuery`, eet/0017).

## Alternatives considered

A block per state: the page would fill with messages that need nothing.

No block in a calm state: the merchant could not tell a page with nothing to
fix from one that had not loaded or was not finished.

Switching on only after the verification passes: before 1 January 2027 it
cannot pass (eet/0018), offline it never ends, and a warning such as an
unusual establishment number does not stop EET accepting sales.

Storing the verification's result in `eetSettings`, so every device sees it:
a column for something the log already keeps.

## Consequences

The merchant sees what to do, one thing at a time; a second problem shows
once the first is solved. The verification's result shows only on the
device that sent it, unless the merchant syncs the EET log (eet/0017);
another device shows no verification status. A verification that failed
before production opened is not repeated by itself when it opens; the page's
next verification or the unconfirmed sales show any trouble then.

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
