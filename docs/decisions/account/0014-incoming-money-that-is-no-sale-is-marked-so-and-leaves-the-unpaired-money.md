# 0014 Incoming money that is no sale is marked so and leaves the unpaired money

Status: accepted
Date: 2026-12-16

## Context

Activity's Transactions tab counts incoming money that no payment claims
as unpaired (navigation/0020), and its tab shows that count. Not every
incoming movement is a sale. An owner puts cash into the register, a
customer's deposit comes back, a supplier refunds an invoice. Such money
has no payment to pair with, so it would stay unpaired for good and keep
the count above zero.

## Decision

- An incoming movement can be marked as no sale, with one of three
  purposes: a deposit, a returned deposit, or other. The mark is the
  `accountTransactionPurpose` row, which shares the movement's id. Its
  `purpose` is `null` once the mark is taken back.
- A marked movement is not unpaired. It leaves the Unpaired filter, the
  count on each account and the count on the tab. Its row says "Not a sale"
  with its purpose.
- The movement's detail offers the three purposes under the payments it
  could be paired with ("Or it is no sale"). Once marked, the detail shows
  the purpose and a button that takes the mark back.
- Marking needs what pairing needs: the Transactions tab is owner-only.

## Alternatives considered

- **A free-text note** says more, but it cannot be counted or filtered.
  The movement already carries its bank message.
- **Hiding the movement** would make the money disappear from the account's
  history, which the accountant still reads.

## Consequences

- An accounting export can later tell deposits from sales by the purpose.
  It does not yet.
- Marking writes one row under the account's owner and syncs like any
  other write.

## Enforced by

- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.test.ts > manual pairing > takes money marked as no sale off the unpaired money until the mark is taken back (account/0014)`
