# 0037 An open bill can be given a name

Status: accepted
Date: 2026-12-07

## Context

Every bill is named by its number, "Bill no. 1". With several bills open at
once, or a group that pays late, staff remember who the bill belongs to,
not its number, and look for "Pepa – Novák company" among the tables and in
the history. The `bill.label` column already synced and both apps already
showed it in place of the number, but nothing wrote it.

## Decision

The staff can type a name for an open bill (`renameBill`). The name replaces
"Bill no. N" wherever the bill is named and syncs to every device of the
account, while the bill's own header keeps the number in its subtitle. The
name is trimmed and cut to 255 characters (`normalizeBillLabel`), and an
empty one gives the bill its number back. Only a bill whose cart can still
be edited can be renamed (`requireEditableBill`): a closed or canceled bill,
or one a live payment locks, keeps the name it has. Renaming needs the same
permission as editing the cart, `sell`, the bill screen's own gate, with no
prompt of its own.

## Alternatives considered

Renaming a closed bill too, to tidy up the history afterwards: a closed bill
is final everywhere else, and every other write to it is refused too.
Refusing a name over 255 characters instead of cutting
it: the field is one line, and nobody types that much on purpose.

## Consequences

Two devices renaming the same bill keep the later name, as with every
other synced column. A name says nothing on its own about who pays; it is
only a label.

## Enforced by

- `packages/core/src/modules/bill/bill-actions.test.ts > renameBill > names an open bill as typed, trimmed, and clears a blank name back to its number`
- `packages/core/src/modules/bill/bill-actions.test.ts > renameBill > refuses a canceled or closed bill`
- `packages/core/src/modules/bill/bill-utils.test.ts > normalizeBillLabel > trims the name, cuts it to 255 characters and reads a blank one as no name`
