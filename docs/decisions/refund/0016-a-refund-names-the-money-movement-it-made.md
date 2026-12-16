# 0016 A refund names the money movement it made

Status: accepted
Date: 2026-12-16

## Context

A refund from the cash register, or to the card through the SwitchioPay or
Qerko terminal, or of a Qerko payment, writes the money that left the
account as an account transaction. That transaction's id was derived from
the refund's (`derive*RefundAccountTransactionId`), a hash, so a refund
could find its movement but a movement could not find its refund. Activity's
Transactions (navigation/0020) therefore listed a refund's movement as
paired with nothing and its screen showed no link to the refund.

## Decision

A refund that moves money stores the id of that movement in
`refund.accountTransactionId`, written in the same batch as the movement.
A movement's row in Transactions reads "Refund · payment number", and its
screen links the refund among what it is paired with. A refund given back
outside the app moves no money and names none.

Refunds recorded before the column existed are not backfilled: their
movements stay unpaired in the list until a migration is asked for.

## Consequences

The derived id stays as it is, so writing the same refund twice still
writes one movement. A movement names one refund at most: a whole refund's
goods and tip each move their own money.

## Enforced by

- `packages/core/src/modules/refund/refund-actions.test.ts > refundPayment > names the cash it handed out, so the movement reads back as the refund's (refund/0016)`
- `packages/core/src/modules/refund/refund-switchio-actions.test.ts > refund to the card through SwitchioPay > a refund to the card names the money the terminal took back (refund/0016)`
