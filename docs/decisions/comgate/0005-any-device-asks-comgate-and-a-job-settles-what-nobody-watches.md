# 0005 Any device asks Comgate about an attempt; a background job settles what nobody watches

Status: accepted
Date: 2026-12-02

## Context

Comgate sends no webhooks: an attempt's outcome is read by polling
`GET terminalPayment/transId/{transId}`, which any device holding the
terminal's login can do (comgate/0001). The device that sent the payment may
be closed, offline or gone while the card is presented, often on another
device than the terminal.

## Decision

`syncComgateCardPayment` settles an attempt from Comgate's answer, on any
device: `PAID` records the money on the attempt's account through the same
approval a SwitchioPay result takes, with Comgate's `cardNumber` as the
masked card and the terminal's login as `terminalId`; `CANCELLED` settles the
attempt with Comgate's `paymentErrorReason` in `failureReason`, which every
device shows; `PENDING` and `AUTHORIZED` change nothing. It acts only on
the attempt the row still holds, rechecked before a decline is written, and
the approval's account transaction derives from the payment and the
account, so the payment screen, the background job and several devices can
poll the same attempt at once and record the money once. A `PAID` that
arrives once the row holds a newer attempt still open records the money but
leaves that attempt's fields as they are, for its own answer to settle; an
ECR approval of an older attempt does the same.

Finito's payment screen polls while it shows a waiting attempt, and offers
no sending it again meanwhile: the terminal holds it, and another attempt
could charge the card twice. Sending again is offered after a definite
failure, and after an unknown outcome with staff's confirmation
(comgate/0003). The `comgateBackgroundJobs` job polls every waiting attempt on any device, first
after a second and then at doubling intervals up to a minute, or at once
when the device comes back online, as Qerko's does (qerko/0005). Only
Finito's APK mounts it, never a demo account, since Comgate answers no
browser.

## Alternatives considered

Polling only on the device that sent the payment, as ECR's lookup is bound
to its SwitchioPay (payment/0019): Comgate answers every device, and the
sending one may be gone.

## Consequences

Each device of the account with Finito's APK open polls a waiting attempt.
A payment is settled once any of them reads the answer.

## Enforced by

- `packages/core/src/background-jobs/jobs/comgate-terminal-sync-job.test.ts > comgate terminal sync job > settles a payment nobody is watching once Comgate reports it paid`
- `packages/core/src/background-jobs/jobs/comgate-terminal-sync-job.test.ts > comgate terminal sync job > polls at once when the device comes back online`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a PAID read by two devices at once records the money once`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a late answer for an older attempt does not settle a newer one`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a late PAID of an older attempt records the money but leaves the newer attempt as it is`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a PAID after staff confirmed the payment by hand records the money once (payment/0035)`
- `packages/core/src/background-jobs/background-jobs.test.ts > background job groups > keeps the Comgate job in a group of its own, out of the app's and the CLI's`
