# 0003 Closings start at a start day, and the opening holds everything before it by rule

Status: superseded by closing/0021
Date: 2026-12-10

## Context

An account that starts closing has a history: months of payments nobody
will close. "Not in any closing" must still mean "still to close", and the
user decided (2026-12-10) that the first press asks for a start day,
by default the 1st of the current month, so the first month's export is
whole.

## Decision

- **The start day.** The first press takes a start day (`yyyy-MM-dd`),
  `defaultStartDay` (the 1st of the month in Prague) when none is given. A
  malformed day or one after today is refused (`InvalidStartDay`).
- **The opening.** A press on a device that sees no opening writes, in the
  same batch as its closing, the device's own `closing` row of
  `kind: "opening"`, its id from the device and the start day
  (`createOpeningId`), its cutoff the start day's midnight in Prague
  (`startDayCutoff`), no number and no content.
- **The effective opening.** Of every opening, the one with the earliest
  cutoff, then the smaller id, holds (`effectiveOpening`). Nothing before
  its cutoff ever enters a closing; nothing pairs those movements with it by
  rows.
- **Two first presses.** Two devices that press first while apart write
  two openings, and the earlier one holds. No opening is ever rewritten
  (its start day is in its id), so the effective cutoff only moves earlier
  as rows sync in. Every closing took its movements from an opening at or
  after it, so no entry ever lies before the opening and none is corrected
  out for it. What lies between the two start days and no closing holds is
  unclosed, and the next press takes it, late.
- Later presses ignore a start day.

## Alternatives considered

- **Entry rows for every movement before the start day**: a batch the size
  of the account's history, to sync to every device, for what one cutoff
  says.
- **No opening, closings from the account's first payment**: the first
  closing would hold the whole history.
- **One opening of a constant id**: the later start day of a device that
  had not synced the closings yet could win last-write-wins, and every
  movement closed before it would read as taken by the opening and be
  corrected out of the closings that rightly hold it.

## Consequences

- A payment before the opening's cutoff reads as "before closings started"
  (`derivePaymentClosingState`).
- A movement that syncs in late with a moment before the opening never
  enters a closing.
- The opening's cutoff bounds what the preview reads: a row no closing
  names is read only from the cutoff on, through the hint indexes
  (closing/0009).
- The Closings tab and an opening's detail show the effective opening; a
  later opening stays a row nothing reads.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the first press writes the opening with the closing`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a start day after today is refused, and today is taken`
- `packages/core/src/modules/closing/closing-number-utils.test.ts > closing numbers and the start day > the default start day is the 1st of the month in Prague`
- `packages/core/src/modules/closing/closing-number-utils.test.ts > closing numbers and the start day > a start day's cutoff is its Prague midnight, and a malformed day has none`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a late first press on another device keeps the earlier opening and corrects nothing`
- `packages/core/src/modules/closing/closing-utils.test.ts > effectiveOpening > is the earliest of every device's openings, then the smaller id, and never a closing`
- `packages/core/src/modules/closing/closing-utils.test.ts > deriveDoubleTakes > a movement one closing took is no double take, whatever its moment`
