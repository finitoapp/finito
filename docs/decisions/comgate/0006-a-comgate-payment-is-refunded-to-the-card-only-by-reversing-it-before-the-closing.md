# 0006 A Comgate payment goes back to the card only as a reversal of all of it, before the terminal's closing

Status: accepted
Date: 2026-12-02

## Context

Comgate's REST API reverses a whole `PAID` payment
(`DELETE terminalPayment/transId/{transId}`) until the terminal closes its
batch; after that it answers 1400. It has no partial reversal, and its
refund to the card (`terminalRefund`) asks for the card again and names no
payment, which the first version leaves out (plan
`docs/plans/comgate-terminal.md`). A reversal may also answer 1500 "Unknown
result" or nothing at all, though the terminal may have taken the payment
back; the payment's status then says so in `reversed`. SwitchioPay's
reversal (refund/0008) is the same act, and Finito records it on
`cardSwitchioRefundAttempt` and `refundCardSwitchio` (refund/0007, 0013).

## Decision

A payment that went through Comgate — its card row carries the
`comgateTransId` of an attempt the terminal approved (`approvedAt`,
comgate/0002, `comgateReversalTransId`); one sent to Comgate but confirmed
by hand never was charged there — goes back to the card only as a reversal of all of it, goods
and tip, while nothing of it was refunded (`reverseComgateCardPayment`).
Finito's refund screen offers the card for "the whole payment" only, and
only on the APK (`comgateReachable`); a part, the tip alone, and a payment
partly refunded already go back in cash or outside the app. The reversal is
a `cardSwitchioRefundAttempt` of kind `reversal` with the payment's
`comgateTransId`, written `pending` before Comgate is asked, and its
approval writes what an approved SwitchioPay reversal writes: the goods'
refund under the reversal's one id, the tip as its own (refund/0011), a
`refundCardSwitchio` row under each with the payment's `transId` (Comgate
gives a reversal no id of its own), and the money going out of the
payment's account.

- 1400 means the payment can no longer be reversed, most likely after the
  closing: the attempt fails as `notReversible`, and the refund screen stops
  offering the card for that payment. Before that, the payment's status is
  read: a payment already `reversed` (an earlier attempt whose answer was
  lost) is recorded as reversed instead, and a status that cannot be read
  leaves the attempt `unknown`, as below.
- A 503 with 1500 "Terminal busy" or "Terminal not connected" reversed
  nothing (the payment stays `PAID`): the attempt is deleted, and staff try
  again once the terminal is free. The terminal stays busy for up to a
  minute after a payment or a reversal.
- Any other 1500, no answer, an unreadable answer or a server error leave
  the attempt `unknown`. `syncComgateCardReversal` settles it from `reversed`, on any
  device; the payment detail asks on a tap and the Comgate job on its own
  (comgate/0005). A payment not reversed is never read as a failed reversal:
  staff check Comgate's portal and dismiss it. A `pending` attempt older
  than its request could last becomes `unknown`.
- Any other refusal (a wrong login, another code) fails as `declined`.
- The reversal goes to the terminal that took the payment: the account's
  current login must be the payment's `terminalId`, or it is refused as
  `ComgateTerminalChanged` before anything is written. A changed password
  is fine.

Unlike a SwitchioPay attempt, which only its launching phone settles, any
device settles a Comgate one; `deviceId` is the device that started it, and
the refunds carry it. Payky offers no refund to the card for a Comgate
payment, as it offers none through SwitchioPay (refund/0007), and shows the
refunds Finito recorded like any card refund.

## Alternatives considered

- A refund to the card through `terminalRefund` after the closing: it needs
  the customer's card again and names no payment, so it is left for a
  second version.
- Reversing what is left after a partial refund: Comgate reverses the whole
  payment, which would return the part twice.
- Reading a payment not reversed after an unknown answer as a failed
  reversal: the reversal may still be on its way, and a second one offered
  in cash would pay the customer twice.

## Consequences

After the terminal's closing a Comgate payment is refunded only in cash or
outside the app until `terminalRefund` exists. A reversal `pending` or
`unknown` blocks every other refund of the payment, to the card, in cash or
outside the app, in Payky too (`isCardRefundRunning`), until Comgate
reports it or staff dismiss it: the customer could otherwise get the money
twice.

## Enforced by

- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > takes the whole payment back, the tip as its own refund`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > after the terminal's closing, Comgate's refusal fails the attempt and records nothing`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > an unknown result is recorded once Comgate reports the payment reversed`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > an answer lost on its way leaves the reversal unknown and blocks another until Comgate tells`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > any device settles a reversal another one started, under the device that started it`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > a pending reversal nothing answers any more becomes unknown, never failed`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > a reversal Comgate refuses because a lost one went through is recorded, not refused`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > refuses before anything is written > a reversal on another terminal than the one that took the payment`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > refuses before anything is written > a partial refund to the card, and a reversal once part was refunded`
- `packages/core/src/background-jobs/jobs/comgate-terminal-sync-job.test.ts > comgate terminal sync job > settles a reversal nobody is watching once Comgate reports it reversed (comgate/0006)`
- `packages/app-shared/src/refund-form.test.ts > deriveRefundOptions > offers the card for a payment that went through Comgate only whole (comgate/0006)`
- `packages/app-shared/src/refund-form.test.ts > isCardRefundRunning > an open Comgate reversal blocks a refund in cash or outside too (comgate/0006)`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > a refusal whose payment status cannot be read leaves the reversal unknown, not refused`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > a busy terminal reverses nothing and leaves no attempt behind`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > refuses before anything is written > a payment sent to Comgate but confirmed by hand, which Comgate never charged`
