# 0007 A Comgate closure belongs to the terminal, not to a device

Status: accepted
Date: 2026-12-02

## Context

On the ECR protocol a closure closes the SwitchioPay on the phone it is
sent from, and the phone is the terminal (payment/0008). A card account on
the `comgate` protocol drives one terminal over Comgate's REST API, under
its login (comgate/0001), from any device of the account; Finito usually
runs on another device than the terminal. `POST terminalClosing.json`
closes that terminal's batch and answers its `batchNumber` and its totals
per currency (`batchData`); it reports no shift, no adjustments and no
terminal time. When the closing does not happen it answers HTTP 503 with
code 1500 and "Terminal busy", "Terminal not connected", "Closing
unfinished" or "Provider unavailable".

## Decision

A Comgate closure is the terminal's, named by its login, and any device of
the account that reaches Comgate (the APK outside a demo,
`useComgateReachable`) may run it (`closeComgateCardTerminal`).

- It is recorded in `cardSwitchioClosure` only when Comgate reports it
  closed, with the login as `terminalId` and the device that ran it as
  `deviceId`; `shiftNumber`, `adjsCount`, `adjsAmount` and
  `terminalDateTime` stay null.
- Of `batchData` only the row in the account's currency is kept; none
  means nothing was taken in it, recorded as zero. Totals in another
  currency are logged, not stored.
- The row's id derives from the login and the batch number, so the same
  answer recorded twice is one row and keeps its first `closedAt`.
- A failure writes nothing and is never retried by itself. A 503 with
  Comgate's 1500 is shown by its message with "try again later"; an answer
  that never came, could not be read, or a server error without it (the
  payment's rule, comgate/0003, `isComgateClosureOutcomeUnknown`) stays on
  screen as an unknown outcome to check in Comgate's portal, since the
  batch may be closed. The screen sends one closing per tap, however fast
  the taps.
- The closure screen follows the account's current protocol: on `comgate`
  it lists the closures of the account under its current login, whichever
  device ran them; the ECR lists (the history, each phone's last closure,
  and a phone's closures since a payment, refund/0008) leave Comgate
  closures out.
- Closing is gated by `confirm`, as on ECR (access/0011). The confirmation
  warns when a Comgate reversal is still unsettled, since Comgate no longer
  reverses a payment after the closing (comgate/0006).

## Alternatives considered

Recording the closure under the device that ran it, as on ECR: the same
terminal would show up once per device, and a phone that only ran the
closure would count as a closed SwitchioPay for its own ECR payments. A
random id per recording: an answer recorded twice would be two closures.
Retrying a busy or disconnected terminal automatically: a closure is
staff's end-of-shift act, and a retry could close a batch hours later than
intended.

## Consequences

Two Finito devices closing at once close one batch, and the one that loses
gets an error or the same `batchNumber`, which is still one row. Closures
of a previous login stay in the table but are not listed once the login
changes. A closing Comgate makes by itself, or one started in its portal,
is not recorded. A terminal switched back to ECR is not closed through
Comgate from Finito. Payky shows no closures, as before (payment/0008).

## Enforced by

- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > records the terminal's closure under its login, with the totals in the account's currency only`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > records a batch with nothing in the account's currency as zero`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > writes the same answer once, however often it is recorded`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > writes nothing when the terminal is busy or not connected`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > writes nothing when Comgate refuses the login`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > a server error without Comgate's answer is an unknown outcome, a busy terminal is not`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > closes through Comgate only on the comgate protocol, with a login`
- `packages/core/src/modules/card-switchio-closure/card-switchio-closure-actions.test.ts > closeComgateCardTerminal (comgate/0007) > keeps the SwitchioPay closures of each phone apart from the terminal's`
