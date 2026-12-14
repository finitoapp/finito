# 0010 Finito's bill detail follows its payment detail

Status: accepted
Date: 2026-12-14

## Context

After the payment detail led with its amount and listed its facts
(design/0009), the bill detail was still web's single card: a "Back to
bill" button above it, then the number, the total, the table, the lines,
the VAT and a yellow "Not paid in full" warning in one block, with the
payments as a bare list of amounts under it. A bill split across payments,
the normal case at a table, read as a fault, and how each payment was made
or what came back took a tap into each one.

## Decision

- **Hero.** The screen's title is the bill's name. Under it, centered and
  without a card, are its status ("Needs a decision" during a
  cancellation collision), its total and one line with its table, when it
  was open and the tips its payments carried. A collision's alert, with
  both ways out, follows right under it. The ⋯ menu copies its id, as the
  payment detail's does.
- **A partly paid bill is progress, not a warning.** While the bill is
  open, or underpaid, a neutral block shows how much is paid and what is
  left. An overpaid bill keeps its warning.
- **Facts.** One list block holds the table, when the bill was opened,
  closed or canceled, the device, its EET sales' state and what was
  refunded.
- **Payments.** One row per payment opens its detail: its method (the card
  it charged), number and time, its amount, a status only when it is not
  paid, and what was refunded from it. Under them is what the payments
  paid: on the bill while it is open, in total once it is not, split into
  the bill's part and the tips.
- **Items** are the bill's lines, its VAT and its total, in a block of
  their own.
- **History.** One timeline orders the bill's opening, each payment, its
  closing or cancellation and each refund.
- **Actions.** The ids sit in one technical block at the end. "Back to
  bill" is pinned at the bottom while the bill is open and gone otherwise.

The hero shows the total, not what is left, even while the bill is open;
the progress block right under it says what is left. Paying the rest
stays on the open bill, with no button for it here.

Payky's web detail stays as it was. The kit components each screen draws
differently are listed with this decision's number in `ui-parity-map.ts`.

## Alternatives considered

- **What is left as the hero's amount while the bill is open**: the
  number changes meaning with the status, and the bill's total, the one
  figure on the receipt, drops out of view.
- **A section of its own for refunds**: a refund belongs to a payment and
  happens at a time, so the payment's row and the timeline already say
  all a section would.

## Enforced by

- `apps/native-app/src/ui-parity/ui-parity.test.ts > a matched screen renders the kit components its web files do`
