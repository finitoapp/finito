# 0002 A payment and its reversal follow the protocol it went through

Status: accepted
Date: 2026-12-02

## Context

A card account's protocol is a setting that staff can switch between `ecr`
and `comgate` at any time (comgate/0001), and a currency change moves the
account to another row. A payment sent to a Comgate terminal, though, is
known only to Comgate under the `transId` it gave: neither SwitchioPay nor
another terminal can tell what became of it or reverse it.

## Decision

A card payment went through Comgate when its `paymentCardSwitchio.comgateTransId`
is set. Its settlement — polling the attempt and recording its approval —
and later its reversal go through Comgate under that `transId`, whatever the
account's protocol says now. The login is read from the attempt's account
row even when the account was turned off or switched back to ECR since
(`cardSwitchioComgateLoginByIdQuery`), and the money is recorded on that
account (payment/0022).

Every attempt writes its protocol on the payment's row
(`paymentCardSwitchio.protocol`, `ecr` or `comgate`; `null`, on a row
written before the column, is `ecr`), and a SwitchioPay launch refused
before it reached the terminal puts the previous attempt's back. That, not
`comgateTransId` — still null after a lost answer (comgate/0003) — tells a
Comgate attempt: SwitchioPay is never asked about it (payment/0019), neither
by the device that sent it nor from the payment screen. While an attempt is
open, Finito's payment screen shows the card tab of its protocol, whatever
the account says now; otherwise the account's.

An approval writes the `comgateTransId` it was charged under, or none for
an ECR approval, and its protocol, so the row names the attempt that charged
the card and the one a reversal names is the one Comgate charged. An ECR
attempt clears both `comgateTransId` and `failureReason` when it starts.

The terminal's closure is not the payment's: it closes the terminal the
account names now, under its current protocol and login (comgate/0007).

## Alternatives considered

Following the account's current protocol: a switch made while a payment is
on the terminal would strand it, and a reversal would go to SwitchioPay,
which never saw the payment.

## Consequences

Switching an account's protocol never orphans an attempt or a payment. A
login changed since the attempt is the one used to poll it; Comgate answers
for the terminal's payments under its current login. The batch of a Comgate
payment whose account went back to ECR is closed in Comgate's portal, or
from Finito once the account is on Comgate again.

## Enforced by

- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > follows an attempt through Comgate though the account went back to ECR since (comgate/0002)`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > records an approval with the card Comgate reports, on the attempt's account`
- `packages/core/src/modules/refund/refund-comgate-actions.test.ts > reversal on a Comgate terminal (comgate/0006) > reverses through Comgate though the account went back to ECR since (comgate/0002)`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > SwitchioPay is never asked about a Comgate attempt (comgate/0002) > not by the device it was sent from, though its answer was lost`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > SwitchioPay is never asked about a Comgate attempt (comgate/0002) > not after a SwitchioPay launch refused on the account switched to ECR puts it back`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > an ECR approval after a declined Comgate attempt names no Comgate payment (comgate/0002)`
- `packages/core/src/modules/account/account-utils.test.ts > cardPaymentProtocol > follows an open attempt's protocol, not the account's switched since (comgate/0002)`
- `packages/core/src/modules/account/account-utils.test.ts > cardPaymentProtocol > follows the account once no attempt is open`
