# 0002 Every movement has one key, and a movement two closings took is corrected once

Status: superseded by closing/0021
Date: 2026-12-10

## Context

A closing takes movements (cs *pohyby*): what moved money of a payment.
"Every movement in exactly one closing" is an exclusive assignment, which
no CRDT gives among writers that are apart (closing/0001). The codebase
already lives with doubles it detects and compensates: two documents of one
payment (tax-document/0002), collision claims (payment/0004).

## Decision

- **Movements.** A `sale` is a settled payment (`derivePaymentSettlement`),
  its moment the settlement; `extraMoney` is a transaction claimed after the
  settlement, its moment `claimedAt`; a `refund` is a refund, its moment
  `refundedAt`, its money below zero (the cash handed out for cash,
  refund/0012); a `correction` takes a double back out.
- **One key each.** `sale:<paymentId>`, `refund:<refundId>`,
  `extraMoney:<paymentId>:<accountTransactionId>` and
  `correction:<movementKey>@<closingId>`. A movement is unclosed while no
  entry has its key. Extra money is keyed by its transaction, not its
  claim, since a hand-made and an automatic claim of one transaction are one
  movement.
- **Entries are never overwritten.** An entry's id comes from its closing
  and its key (`createClosingEntryId`), so two closings that took one
  movement write two rows, and both survive the merge with what each froze.
- **Detect.** A key with two entries was taken twice (`deriveDoubleTakes`).
  The closing with the earlier cutoff keeps it, then the one with the
  smaller id; every device reads it the same way. A key whose closings have
  not all synced waits.
- **A sale's transactions are its keeper's.** The transactions a sale took
  are those its keeper froze; one only a surplus entry froze goes back out
  with its correction and closes as extra money (`paymentMovements`). While
  a closing of the sale has not synced, no transaction any sale entry froze
  closes as extra money.
- **Per transaction too.** Extra money whose transaction the sale's keeper
  froze as well, closed by a device that had not seen that closing yet, was
  taken twice under another key: the sale's keeper holds it and every entry
  of that extra money is surplus. It waits while a closing of the sale has
  not synced.
- **Compensate once.** The closing device books into its next closing a
  negative `correction` of each surplus entry, naming the closing that took
  it twice (`correctsClosingId`). Its key names that closing, so it is
  booked once; the movement's day of supply and VAT go back out with it.
  The corrections of an entry are a movement of their own: the first holds
  it and one taken twice is corrected the same way, so each entry counts
  one, less what its corrections count (`correctionsDue`). When an earlier
  closing syncs in and becomes the sale's keeper, extra money corrected
  because the old keeper froze its transaction is held again: its
  correction is itself corrected, so the transaction never ends up in no
  entry.
- **A payment's detail** names each closing that took its sale; one that
  took it twice reads as corrected, or as corrected by the next closing.

## Alternatives considered

- **An entry id from the movement alone**: at most one entry after a merge,
  but last-write-wins then hides which other closing took it.
- **A `closingId` column on payments and refunds as the truth**:
  last-write-wins hides a double assignment instead of showing it. Such a
  column exists now only as a hint for finding what is not closed yet
  (closing/0009). The owning modules write it, and the entries outrank it.

## Consequences

- An export of the closings sums right after a double take without
  touching a closing already exported: the correction is a row of a later
  closing.
- The preview lists the double takes among the payments of closings this
  device has not verified yet (`ClosingPlan.doubleTakes`, closing/0009). An
  uncorrected double take keeps its closings unverified, so it stays listed
  until its correction is booked. A closing that took a movement twice and
  was corrected is marked on the closings list (`corrected`).

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a movement two devices' closings took is corrected once by the closing device`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a sale two closings froze with different transactions keeps the keeper's and closes the other as extra money`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a refund enters with its money below zero and the cash it took out`
- `packages/core/src/modules/closing/closing-utils.test.ts > deriveDoubleTakes > keeps the closing with the earlier cutoff, then the smaller id`
- `packages/core/src/modules/closing/closing-utils.test.ts > deriveDoubleTakes > reads a correction already booked, and waits while a closing has not synced`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > extra money whose transaction the sale's keeper froze too is corrected out`
- `packages/core/src/modules/closing/closing-utils.test.ts > deriveDoubleTakes > extra money the sale's keeper froze too is taken twice, and taken back when an earlier keeper did not freeze it`
- `packages/core/src/modules/closing/closing-utils.test.ts > derivePaymentClosingState > marks a closing that took the sale twice, corrected or not`
