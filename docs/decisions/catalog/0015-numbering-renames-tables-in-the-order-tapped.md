# 0015 Numbering renames tables in the order tapped, from a prefix and a start

Status: accepted
Date: 2026-12-06

## Context

Tables are named by the merchant, mostly with a number ("Stůl 1",
"T10"). After tables are added or moved on a plan (catalog/0014), their
numbers rarely run in an order staff can follow. Renaming them one by one
costs a form per table. The agreed design of the table plan editor numbers
an area's tables in one step.

## Decision

Finito only.

- Numbering renames the tables **in the order they were tapped**: the
  prefix the merchant types (empty for numbers alone) followed by the
  start number, then the next number for each next table
  (`numberTableNames`). A prefix "T" from 10 gives T10, T11, T12.
- The automatic variant takes the area's placed tables as a page is read,
  rows from the top, each left to right (`tablesInReadingOrder`); a table
  whose centre lies within the depth of a row's topmost table belongs to
  that row.
- The new names are written together in one batch (`updateTables`).
  Tables left out keep their names; bills stay on their tables, only the
  names change.
- A number two tables of the area end up sharing is reported as a
  duplicate name by the plan's checks, and like every check it does not
  block saving (catalog/0014).

## Alternatives considered

Storing a table number apart from its name, which every screen showing a
table would have to combine and which the merchant could not spell as
they like. Renumbering every table of the area automatically after each
move, which would rename tables staff already know without asking.

## Consequences

A bill points at its table by id and reads the table's name when shown,
so after numbering every bill on a renamed table, past ones included,
reads under the new name.

## Enforced by

- `packages/core/src/modules/area/area-plan-utils.test.ts > numbering > names tables in the order tapped from the prefix and start`
- `packages/core/src/modules/area/area-plan-utils.test.ts > numbering > orders placed tables left to right, top to bottom`
- `packages/core/src/modules/table/table-actions.test.ts > table actions > places, renames and reorders several tables, each batch at once`
