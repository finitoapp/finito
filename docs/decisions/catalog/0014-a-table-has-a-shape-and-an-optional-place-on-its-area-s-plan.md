# 0014 A table has a shape and an optional place on its area's plan, whose checks never block saving

Status: accepted
Date: 2026-12-06

## Context

The floor view showed tables as a grid of tiles, nothing like the room.
The agreed design of the table plan editor draws each area (catalog/0013)
as a rectangular room with its tables where they stand, so staff find a
table the way guests sit. Many venues will never draw a plan, and a table
must sell whether or not it has a place on one.

## Decision

Finito only.

- A plan is drawn on a grid of **plan cells** 50 cm a side
  (`PLAN_CELL_CM`); every position and size is a whole number of cells,
  measured from the room's top left corner. The room is a rectangle,
  `area.planWidth` × `area.planHeight`, 20 × 14 cells (10 × 7 m) for a new
  area.
- A table has a **shape**, `square`, `round` or `rect` (`table.shape`;
  null is square), and an optional place, `planX`/`planY`: null on either
  is an **unplaced table**, which sells from the grid like any other. Its
  size `planW`/`planH` is null for the default of its shape and seat count
  (`defaultTableSize`: square 2 × 2 up to two seats, else 3 × 3; round 2,
  3, 4 and from seven seats 5 across; rect 2 deep and 4 long up to four
  seats, 2 longer for each two more; no seat count sizes as four).
  Turning a table swaps width and depth; there is no angle.
- **A table given another shape takes the new shape's default size**
  (`planW` and `planH` set to null), unless the same change sizes it: a
  size set for a long table means nothing on a round one. Its place stays.
  Every write of a table adds this to the change (`completeTableUpdate`,
  through `updateTable` and `updateTables`); the plan editor adds it before
  keeping its undo, so undoing a new shape brings the old size back.
- The plan's chairs are drawn from the shape and the seat count
  (`chairPositions`), never stored; a table without a seat count has none.
- A plan may hold **elements**, labelled rectangles such as a bar counter
  (`areaElement`, kind `zone`).
- The plan is **checked** after each change (`checkAreaPlan`): tables that
  overlap each other or an element (a round table as its circle), a table
  reaching past the walls, and tables of the area sharing a name, case and
  surrounding spaces aside, are errors; two tables under 60 cm apart that
  do not touch are a warning (touching tables are joined on purpose).
  **The checks never block saving**: every change is written as made, and
  the issues are only shown. The plan is an aid, not a condition of sale.
- The editor writes the tables it moves, resizes, turns or places together
  in one batch (`updateTables`), so no device sees half of one change.

## Alternatives considered

Refusing to save a plan with errors, which would leave the editor holding
changes nobody can keep while the merchant hunts for free space, and lose
them if the app closes. Free positions in centimetres, which make
aligning tables by hand fiddly and the checks a matter of tolerances. An
angle column for turned tables, which a rectangle turned by 90° does not
need.

## Consequences

No migration: all the new columns are nullable, so existing tables are
square, unplaced and in no area. A version of the apps released before
this decision does not know the columns and keeps selling from the grid.

Doors, windows and rooms that are not rectangles are left for later; the
element kind is an enum that can grow.

## Enforced by

- `packages/core/src/modules/area/area-plan-utils.test.ts > defaultTableSize > a %s table for %s seats is %i × %i cells`
- `packages/core/src/modules/area/area-plan-utils.test.ts > tableSize > turns a table by swapping its width and depth`
- `packages/core/src/modules/table/table-utils.test.ts > completeTableUpdate > a table given another shape takes its default size, unless the change sizes it`
- `packages/core/src/modules/table/table-actions.test.ts > table actions > moving a table to another area drops its place, and a new shape its size`
- `apps/native-app/src/features/catalog/table-plan/plan-history.test.ts > plan history > writes a new shape with its default size, and undoes it to the size it had`
- `packages/core/src/modules/area/area-plan-utils.test.ts > chairPositions > draws no chairs for a table without a seat count`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > reports overlapping tables as errors and touching ones not at all`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > checks round tables as circles`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > warns of a passage under 60 cm between tables that do not touch`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > reports a table that reaches past the walls, by how far`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > reports a table standing on an element`
- `packages/core/src/modules/area/area-plan-utils.test.ts > checkAreaPlan > reports tables of the area sharing a name, placed or not, case and spaces aside`
- `packages/core/src/modules/area/area-actions.test.ts > area actions > saves a plan its checks find fault with`
- `packages/core/src/modules/table/table-actions.test.ts > table actions > places, renames and reorders several tables, each batch at once`
