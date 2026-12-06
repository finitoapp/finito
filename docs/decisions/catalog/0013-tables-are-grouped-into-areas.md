# 0013 Tables are grouped into areas, and deleting an area keeps its tables

Status: accepted
Date: 2026-12-06

## Context

A venue's tables stand in parts of it the staff name: the hall, the
terrace, the bar ("Sál", "Terasa", "Bar"). Finito listed every table in one
flat list ordered by `sortOrder`, so a café with a terrace had no way to
show the terrace's tables together, and nothing to hang a floor plan on
(catalog/0014). The agreed design of the table plan editor groups tables
into areas, each with its own plan.

## Decision

Finito only; Payky keeps its flat list of tables.

- An **area** (`area`, `packages/core/src/modules/area`) has a name, a
  `sortOrder` and the size of its plan's room. A new one is appended after
  the last (`createAreaAtEnd`); areas are reordered by the whole order at
  once (`reorderAreas`), in one batch.
- A table belongs to one area or to none (`table.areaId`, nullable).
- **A table moved to another area, or out of any, leaves its place** on
  the old area's plan (`planX` and `planY` set to null), unless the same
  change places it: a place in one room means nothing in another. Its
  shape and size stay. Every write of a table adds this to the change
  (`completeTableUpdate`, through `updateTable` and `updateTables`), so no
  screen has to remember it.
- **Deleting an area keeps its tables**: in the same batch the area and
  the elements of its plan are deleted, and each of its tables is left in
  no area and off any plan (`areaId`, `planX` and `planY` set to null). Its
  shape and size stay, so a table placed again keeps them. Bills, open or
  not, stay on their tables.

## Alternatives considered

Deleting an area's tables with it, which would strand an open bill on a
deleted table (`deleteTable` refuses that for the same reason) and throw
away tables the merchant may only want to regroup. Refusing to delete an
area that still has tables, which makes the merchant move every table out
by hand first for no gain: a table without an area still sells.

## Consequences

`area-actions.ts` writes only `area` and `areaElement`; the table half of
the delete is `unassignTableRows` from `table-actions.ts`, folded into the
same batch. A device that assigns a table to an area while another deletes
it leaves that table pointing at a deleted area; readers treat a table
whose area is not among the live areas as one in no area.

## Enforced by

- `packages/core/src/modules/area/area-actions.test.ts > area actions > appends areas with a 20 × 14 room, updates and reorders them`
- `packages/core/src/modules/area/area-actions.test.ts > area actions > deleting an area deletes its elements and keeps its tables, unassigned and unplaced`
- `packages/core/src/modules/table/table-utils.test.ts > completeTableUpdate > a table moved to another area or out of any leaves its place, unless the change places it`
- `packages/core/src/modules/table/table-actions.test.ts > table actions > moving a table to another area drops its place, and a new shape its size`
