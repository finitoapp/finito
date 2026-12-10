# 0003 A lost answer to creating the payment is an unknown outcome

Status: accepted
Date: 2026-12-02

## Context

`POST terminalPayment` has no idempotency key, and Comgate may have sent the
payment to the terminal even when its answer never reached the device: a
network failure, a timeout, or an answer we cannot read. Without the
`transId` the app cannot ask Comgate about it. A second attempt could charge
the card twice, as a SwitchioPay result without an answer could
(payment/0006).

## Decision

`payPaymentWithComgateCard` writes the attempt unresolved before it asks
Comgate. When creating the payment fails without a definite answer — no
answer at all (`ComgateNoResponseError`), an answer it cannot read, any
server error (HTTP 5xx, with or without a Comgate code), or one of Comgate's
codes that refuse nothing: 1100 "Unknown error", 1200 "Database error",
1399 "Unexpected result", 1500 "Unknown result" (`isComgateUnknownOutcome`)
— the attempt stays unresolved with no `comgateTransId`: an unknown outcome.
Another attempt needs `retryUnresolved`, staff's confirmation, and canceling
the payment needs `confirmUnresolved` (payment/0025). Finito asks staff to
look the payment up in the Comgate portal by its reference, the payment's
variable symbol sent as `refId`, before either, and offers the confirmation
by hand where the account allows it (payment/0035).

A definite refusal — a refused login, a client error, any other code under
a 4xx (1107, 1301, 1309, 1310, 1400, ...), and Comgate's 503 with 1500
"Terminal busy" or "Terminal not connected" (`comgateTerminalRefusal`): the
payment never reached the terminal, and the `transId` Comgate names in it is
`CANCELLED` at once — charged nothing and settles the attempt. A refused
login is a 401 or a 403 saying "Unauthorized access!"; another 403 is read
by its code. A reversal (comgate/0006) and a closing (comgate/0007) read an
unknown answer by the same rule.

## Alternatives considered

Treating a lost answer as a failure: the card may have been charged, and the
next attempt would charge it again. Looking the payment up by `refId`:
Comgate's API offers no such search.

## Consequences

Staff check the Comgate portal after a lost answer. A payment left unknown
blocks nothing else and keeps its bill open until they decide.

## Enforced by

- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a lost answer to creating the payment (comgate/0003) > stays unknown and needs staff's confirmation before another attempt`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a lost answer to creating the payment (comgate/0003) > keeps the payment from being canceled until staff confirm (payment/0025)`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a refusal to create the payment settles the attempt`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > a terminal that turns busy after the status check settles the attempt (comgate/0003)`
- `packages/core/src/integrations/comgate/comgate-terminal-client.test.ts > comgate terminal client > a terminal Comgate could not reach is a definite no`
- `packages/core/src/integrations/comgate/comgate-terminal-client.test.ts > comgate terminal client > a 403 refusing something else than the login is a result error`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > an answer to creating the payment that refuses nothing (comgate/0003) > %s stays unknown`
