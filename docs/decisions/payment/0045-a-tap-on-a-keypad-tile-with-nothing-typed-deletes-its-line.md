# 0045 A tap on a keypad tile with nothing typed deletes its line

Status: accepted
Date: 2026-12-27

## Context

A keypad with a key row (payment/0041, payment/0042) said the same thing
several times: a pill above the amount counted the lines and gave their
total, which Charge says too; a hint under the amount said what to do next;
the row had the title "Kind of goods"; and a key with a line had a gold
fill, its amount and a check. Deleting a line took opening a sheet from the
pill. The product owner asked on 2026-12-27 for the repetition to go and for
the key itself to delete its line.

## Decision

In Finito, on a keypad with a key row:

- **With nothing typed, a tap on a key with a line deletes that line**, the
  whole amount, without a confirmation (`tapKeypadKey`). With an amount
  typed a tap adds to the line, as before. A key without a line is off while
  nothing is typed.
- **A small muted cross in the key's corner says so**, only while the tap
  would delete: with an amount typed the tap adds, so the cross is hidden.
- **The pill, the hint, the row's title and the check are gone**, and the
  lines sheet with the pill: a key shows its line's amount, and Charge the
  total.
- **A line whose tile left the keypad keeps a key** after the others, until
  it is deleted or paid (`keypadKeys`), since no sheet lists it any more. It
  takes no further amount and no long press edits it.

## Alternatives considered

- **Keeping the sheet behind another control**, for the totals per VAT rate
  and Delete all. The document has the totals, and a sale has few lines.

## Consequences

- The sale's totals per VAT rate are not shown before it is paid.
- Tapping a key twice right after typing deletes the line the first tap made;
  the key loses its fill and amount, and the amount is typed again.

## Enforced by

- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > a tap with nothing typed deletes the tile's line, with an amount adds to it (payment/0045)`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > a line keeps a key after its tile left the keypad (payment/0045)`
