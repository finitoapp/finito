# 0009 What is not closed yet is read by a hint the press writes, and the entries stay the truth

Status: superseded by closing/0021
Date: 2026-12-10

## Context

The preview, the press and the Closings tab read every movement from the
opening on and every entry, so their cost grew with the account's whole
history. A review measured it (2026-12-10) on a seeded account with one
closing per 100 payments: at 50,000 payments a preview took 1.5 s, a press
1.6 s, and every write cost 0.6 s while the Closings tab was open. The user
decided (2026-12-10) on a hint per movement row, with the entries staying
the truth (closing/0002).

Evolu syncs a batch in parts, not as one write. A protocol message holds
only the CRDT messages that fit its size limit, and the rest follow in later
rounds (`createProtocolMessageFromCrdtMessages` in @evolu/common's
`src/local-first/Protocol.ts`). Each message is applied in its own
transaction (`writeMessages` in `Db.ts`). A device can hold a hint before
the closing it names, or a closing before its entries.

## Decision

- **The hints.** `payment`, `refund` and `reconciliationClaim` get a
  nullable `closingId`. Each has an index on `(closingId, its moment,
  isDeleted)`: `confirmedPaidAt`, `refundedAt` and `claimedAt`. The press
  writes the hint in the batch of its entries: on the payment of each sale
  it takes, on each refund, and on each claim whose money it takes.
- **Written by the press only.** The owning modules export one writer each
  (`markSalesClosed`, `markRefundsClosed`, `markClaimsClosed`). Only
  `upsertClosing` calls them. No other write names or spreads a
  `closingId`.
- **Candidates.** A preview reads the payments in a union of index seeks
  (`candidatePaymentIdsSql`, `ClosingReads`):
  - rows with no hint and a moment from the opening on;
  - rows whose hint names an open closing;
  - the suspect payments of the entries of closings this device has not
    verified (below).

  A closing is open when it is not whole (closing/0005, a closing whose
  content cannot be read included) or missing here. The
  candidates are a superset. The planner narrows them by the entries, so a
  wrong hint never closes or holds a movement by itself.
- **Missing closings.** A closing named by a hint or an entry with no
  closing row here is an orphan, found by a loose index scan over the
  `closingId` indexes (`orphanClosingIdsQuery`). Only the preview and the
  press run it; no live screen keeps it loaded.
- **Verified here.** A device marks a closing verified
  (`_closingVerified`, `markClosingsVerified`) when all of these hold
  (`verifiableOf`):
  - it is whole;
  - no suspect payment of its entries has a correction due;
  - no suspect payment of its entries has a movement whose hint names a
    closing that holds no entry for it.

  Each closing stands on its own: one that never becomes whole, or one
  that is missing, keeps back only its own mark. This is sound because a
  whole closing has all its entries here. Any entry that arrives later
  belongs to a closing that is not verified yet, and that closing's check
  reads every entry of its suspect payments, the verified closings'
  entries included. A double take is thus checked when the last of its
  closings is verified.
- **Where the marks live.** `_closingVerified` is a local-only table of
  the app database: Evolu never syncs a `_` table and deletes it with the
  database. A mark therefore goes with the entries it vouches for, and an
  account removed and added again checks every closing anew.
  `closingDeviceState` stays in the device database, since it describes
  this device, not the account's data.
- **Who marks.** The preview reads again through queries of its own
  (`closingFactQueries.verify`) and marks only what that read finds, and
  the press marks in its batch from its own read
  (`closingFactQueries.press`). A screen, the preview's check and the
  press never share a query, so neither mark rests on a tab's cache
  (closing/0001), and the preview still plans exactly what the press
  takes.
- **One pass.** An entry can count less than once only when its payment has
  a key taken twice, or extra money or a correction among its entries
  (`wantedCounts`). Such a payment is a suspect (`suspectPaymentSql`),
  which an unverified closing's entries test through the covering index
  `closingEntry(paymentId, isDeleted, movementKey, kind)`. Only suspects
  are loaded, with their entries; a closing whose payments are none is
  verified without loading any. A movement whose hint names a whole closing
  without its entry is a suspect too. The press wrote that hint with the
  closing's entries, so the movement went to another key of its payment,
  which is a double take. A device's first preview thus verifies all its
  closings in one pass over their entries, and the steady state checks the
  last closing's entries alone.
- **Late hints.** A row whose movement an entry holds but whose hint is
  null (a hint cleared after its press, or a claim that arrived after the
  sale was taken) is named by the next press (`lateHintsOf`). It names the
  closing that keeps the movement: the earliest cutoff, then the smaller
  id, and only once every closing holding it has synced. Its entry keeps
  it from being taken twice.
- **Rows no entry holds.** A row no entry will ever hold stays a
  candidate: a confirmed payment with no money, a claim whose transaction
  was deleted, a sale whose document never comes. They are few and do not
  grow with the closings, and the read stays a seek per row.
- **Bounded reads elsewhere.**
  - Document facts are loaded by candidate id
    (`paymentsDocumentFactsQuery`, `refundsToCorrectAmongQuery`), and a
    bill's documents are read from the bill's payments first.
  - Double takes are read for the given closings' payments
    (`doubleTakeEntriesQuery`).
  - The closings list carries `corrected`.
  - A payment's detail plans its own sale (`previewPaymentClosing`).
  - The export reads `plan.movements` and its period's entries.
  - `closingEntry(closingId, isDeleted, paymentId)`,
    `closingEntry(paymentId, isDeleted, movementKey, kind)`,
    `closingEntry(correctsClosingId, isDeleted)` and `refundLine(refundId)`
    are indexed.
- **The live tab.** `useLiveClosingPreview` keeps `closingsQuery` and the
  movement queries of the last plan's reads loaded, and plans again when
  they change.

## Alternatives considered

- **The hint as the truth**: last-write-wins hides a double assignment
  (closing/0002), and a partial sync would close a movement whose entry
  never arrives.
- **No payment hint, its claims only**: a sale's moment is when it was
  confirmed paid, which can come after a claim from before the opening.
- **Reading every closing's entries on every preview**: that is the cost
  this decision removes.

## Consequences

- At 50,000 payments a preview takes 36 ms, a press 65 ms, and a write
  with the Closings tab open 14 ms, against 1.5 s, 1.6 s and 0.6 s before.
  What still grows is the closings list, its orphan walk included, with one
  row or seek per closing, never per payment.
- A device verifies each closing once. Its first preview passes over every
  entry's index once and writes its marks: 0.36 s at 50,000 payments
  on a desktop, against 8.6 s when every payment of every entry was loaded.
- The hints are new columns, and no migration fills them. Until a press
  writes them, an older account's movements from the opening on are read
  as candidates, as they were before this decision.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > the press names its closing on the payment, the claims and the refunds it took`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > a hint whose closing is missing or not whole leaves its movement to be read`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > an entry whose closing has not synced holds its movement, and its closing is read as missing`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > a closing verified here is checked again when another closing of its movement syncs in`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > a device verifies its closings in one pass, reading only the payments that could hold a double take`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > verified marks go with the app database, so an account added again checks a double take whose closings sync back in any order`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > a closing that is not whole keeps back only its own verification, and is checked once its entries arrive`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > a row whose movement an entry holds but that names no closing is named by the next press, which takes nothing twice`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > the preview, a payment's own preview and the press take the same movements`
- `packages/core/src/modules/closing/closing-utils.test.ts > isClosingWhole > a closing whose content cannot be read is not whole, and an opening has nothing to wait for`
- `packages/core/src/modules/closing/closing-query-plans.test.ts > every query a preview, a press or a live closing screen runs seeks the history, never scans it (closing/0009)`
- `packages/core/src/modules/closing/closing-query-plans.test.ts > a screen, the preview's check of what it may mark verified and the press never share a query, so the press reads past every tab's cache (closing/0001)`
- `packages/core/src/modules/closing/closing-hint-isolation.test.ts > the closing hints are written by the press only > only the three hint writers name closingId in a write`
- `packages/core/src/modules/closing/closing-hint-isolation.test.ts > the closing hints are written by the press only > only the press calls them`
- `packages/core/src/modules/closing/closing-hint-isolation.test.ts > the closing hints are written by the press only > no other write spreads a closingId in`
