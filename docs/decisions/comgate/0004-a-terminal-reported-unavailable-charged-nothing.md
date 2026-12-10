# 0004 A terminal reported offline or busy before the payment charged nothing

Status: accepted
Date: 2026-12-02

## Context

Comgate reports a terminal `ONLINE`, `OFFLINE`, `BUSY` or `UNKNOWN`
(`GET terminal.json`). A payment sent to a terminal that is off or taking
another payment fails, but only after the attempt was written and the
payment created, leaving staff a question nobody needed to ask, as a
refused SwitchioPay launch would (payment/0020).

## Decision

`payPaymentWithComgateCard` asks for the terminal's status before it writes
the attempt or creates the payment. `OFFLINE` or `BUSY` refuses with
`ComgateTerminalUnavailable`, which is not an unknown outcome: nothing is
written and the next attempt needs no confirmation. A status call that fails
refuses with its own error, also before anything is written. `UNKNOWN` goes
ahead, since the terminal may well take the payment.

## Alternatives considered

Sending the payment and reading the failure from its status: it costs an
attempt to settle and a poll, for an answer known before.

## Consequences

Every attempt costs one more call to Comgate. A terminal that goes offline
right after the check is caught by the payment's own status, as any decline.

## Enforced by

- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a terminal Comgate reports unavailable (comgate/0004) > %s charges nothing and writes nothing`
