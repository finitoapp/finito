# 0009 Finito's payment detail leads with its amount and lists its facts

Status: accepted
Date: 2026-12-14

## Context

Finito's payment detail drew web's cards one under another: a summary
card, the card terminal's card, the bill's card with the whole bill's
current lines, an EET card per sale, the reconciliations with a technical
block in each, and a final technical block. Staff looking for "was it paid,
how, and for what" read through ids and repeated amounts, the bill's
total and lines told another payment's part of the bill as if it were this
one's, and a partly paid bill showed as a yellow warning, though it is the
normal way to split a bill.

## Decision

- **Hero.** The screen's title is the payment's number. Under it, centered
  and without a card, are the status, the amount and one line saying how
  and when it was paid, its tip, when a pending payment expires, or when it
  was canceled. A collision's alert, with both ways out, follows right under
  it.
- **Facts.** One list block holds what the payment is: the card it charged,
  each method and its account and VS, the cash received and change, the
  tip and its share, the bill (a row opening it), each EET sale's status
  and the device.
- **What this payment paid for.** The payment's own frozen lines
  (catalog/0003), its tip, its VAT and a total equal to its amount, not the
  bill's current lines. A payment from before the snapshot shows the bill's
  current lines under a note saying so.
- **A partly paid bill is progress, not a warning.** While the bill is
  underpaid and its lines have not changed since the payment, a neutral
  block shows how much of it is paid and what remains, with a button
  opening it. Any other mismatch keeps its warning.
- **An EET sale draws a card only while it needs attention**: pending,
  refused, unsupported, overdue, a test, waiting on another device, or
  answered with warnings. A confirmed sale is a row in the facts and an
  event in the timeline.
- **History.** One timeline orders the payment's creation, each
  reconciliation, its cancellation and each EET confirmation, with the
  Qerko attempts under it.
- **One technical block** at the end holds every id the screen used to
  scatter: the payment's, the card's, each EET sale's and each
  reconciliation's.
- **Actions.** Delete and Copy ID sit in the header's ⋯ menu. The screen's
  main action is pinned at its bottom: "Back to payment" while pending,
  "Refund" when paid and a refund can start, none during a collision.

Payky's web detail stays as it was. The kit components each screen draws
differently are listed with this decision's number in `ui-parity-map.ts`.

## Alternatives considered

- **A story told as one timeline from top to bottom** (variant B of the
  mockups): the amount and method sink below the events, and a
  reconciliation's details fill the screen staff glance at most.
- **Tabs** for overview, items and history (variant C): hides the items
  and the EET state behind a tap, and a tab bar on a detail screen is a
  pattern nothing else in Finito uses.

## Enforced by

- `apps/native-app/src/ui-parity/ui-parity.test.ts > a matched screen renders the kit components its web files do`
