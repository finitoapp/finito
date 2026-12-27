# 0042 Charge waits for a keypad tile instead of asking

Status: accepted
Date: 2026-12-20

## Context

payment/0040, which payment/0041 keeps for the sale of several lines, let
Charge take an amount typed and not yet given a key: it asked "Druh zboží"
in a dialog of buttons and made the answer a line. The dialog closed on the
tap, so the chosen button never showed it was chosen, and the tip and
payment screens that followed did not say what the amount went to. Staff
could not tell whether they had tapped the right kind of goods.

## Decision

In Finito, on a keypad with a key row (payment/0041), an amount typed and
not yet given its tile's key keeps Charge off, labelled "Choose a kind of
goods first" (`chargeWaitsForTile`). Nothing asks which tile it was:

- While an amount is typed, every key is rimmed in gold, so the row reads as
  the next step (the hint under the amount that said it too is gone,
  payment/0045).
- A tap on a key makes the amount that tile's line, as before. A key with a
  line is filled with the gold tint and shows its amount, so what each
  amount went to stays in sight until Charge (its check and the lines sheet
  that deleted a line are gone, payment/0045).
- Charge pays the lines once nothing is left typed. A key row that appears
  between the render and the press charges nothing.
- A keypad without a key row is unchanged: no tile charges the amount as it
  is, and one custom tile makes it that tile's line when the payment is
  created.

The question stays for an item of a bill without a rate (payment/0038), and
Payky keeps its general item question.

## Alternatives considered

- **A list in a bottom sheet, chosen and then confirmed.** Sure, but a tap
  more on every sale, and the question still comes after Charge.
- **The list in the keypad's place after Charge**, one tap choosing and
  going on, and **the dialog kept with a pause on the chosen row.** Both
  keep a step after Charge that the key row already offers before it.
  The mockups are on the design canvas "Druh zboží na klávesnici".

## Consequences

- Typing an amount and pressing Charge at once, the habit the dialog
  allowed, now takes the tile's key first; the button says so.
- The tip and payment screens still do not repeat the lines; the keys
  before Charge carry them.

## Enforced by

- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > an amount typed on a key row waits for its tile before Charge`
