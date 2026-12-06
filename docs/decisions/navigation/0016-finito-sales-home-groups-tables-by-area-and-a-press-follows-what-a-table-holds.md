# 0016 Finito: Sales home groups tables by area, sells off a table from rows, and a press follows what a table holds

Status: accepted
Date: 2026-12-06

## Context

Home's Sales mode (navigation/0004) was web's pos overview: floor stats
(occupied tables, open bills, total) on the most valuable space, a
free/occupied filter that saves nothing at 6 to 15 tables, a "no table"
strip whose empty state and loudest button took a whole row and whose
bills were anonymous chips in a horizontal scroll, two different "+"
buttons, a table with several bills showing chips that did not say whose
bill was whose and a body that did nothing, a 10 % gold that read as olive
on the dark page, and six tables on a phone. Tables are now grouped into
areas with plans (catalog/0013, catalog/0014). The owner reviewed a
redesign (mockups of the tables grid, a table's sheet, selling without
tables, areas, the tile's states and a wide window's grid with a side
panel) and agreed it.

## Decision

Finito alone; Payky keeps web's pos overview as it is.

- **Areas as chips.** While at least one area has tables, a row of chips
  under home's header picks Everything, No table (with its count of open
  bills) or one area (with its occupied and all tables, "Hall 4/8"). The
  choice is the device's view state (`payky.posAreaFilter`) and falls back
  to Everything once its chip is gone. An area without tables gets no chip
  or section. The floor stats and the free/occupied filter are gone.
- **Everything** lists the open bills on no table as rows (while there are
  any), then one section per area, headed by its name and "N of M
  occupied", with its tables' grid, then the tables in no area, headed "No
  area" only while chips show. No table lists only those bills; an area's
  chip only its grid (`salesAreas`). An account without tables sells from
  the list of bills alone, with an empty state when none is open and a
  quiet link to add tables.
- **A bill's row** reads its name, or "Bill #N", a payment under way,
  its pieces and time open, and its total; the list a counter sells from
  leads each with the name's initials or its number.
- **One tile per table**, drawn only from `tableDisplay`: a free table is
  its block edge alone with a muted name and its next reservation, seats or
  empty bill (navigation/0017); an occupied one the gold (`occupied`, the
  tile spec's `#FBE7A6` on the light page) with its amount (never
  truncated, the name is), time open and pieces, and its next reservation
  on a line of its own; one being paid the info tone with "Paying", a
  partly paid one "Balance due"; several bills a count on a badge, a
  payment's badge winning; a bill open 2 hours warns and 12 hours alarms.
  No button sits on a tile. A phone shows three columns, fewer when too
  narrow, more on a wide window; a tile is at least 96 high (design/0007).
- **A press follows what a table holds** (`tablePressAction`): a free
  table starts a bill on it, or opens its empty bill; a table with one bill
  opens it; with several, its sheet. A long press on any table opens its
  sheet: its bills as rows, their total ("Table total", none across
  currencies), its next reservation and "New bill at this table".
- **The foot.** A phone, and any window narrower than the rail's 961 px,
  keeps a bar on the bottom edge: how many bills are open on how many of
  the tables ("Bills: 11 · Tables: 8/18"), their total, and New bill, a
  bill on no table minted once per visit of home. A wide window puts the
  same in the header and, while there are tables, shows the table pressed
  in a side panel beside the grid (a press, or a long press, selects it,
  ringed in the ink): its bills, a single bill's lines and total, Open bill
  and New bill at this table. Nothing is paid from home.

## Alternatives considered

- **Keeping the filter and the stats**: the waiter needs neither before
  each tap; occupancy is the tile's fill.
- **Bills on no table as chips, or a tile of their own**: a counter selling
  without tables could not tell its bills apart, nor read their totals.
- **A "+" on an occupied tile**: two looks for one action, and a target
  that a finger meaning the tile hits. A new bill at a table is in its
  sheet and panel.
- **Pay from the panel**: the bill's screen pays, with its tip step and
  checks; a second way in is left for later.
- **A chip for an area without tables**: it selects an empty screen.

## Consequences

- The tile's tones `occupied`, `paying`, their pressed fills, `on-info` and
  `overdue` are theme keys (`themes.ts`); the bill's and the reservation's
  table pickers keep `TableTileShell`.
- An area's content is chosen in one place on the page, so a plan of the
  area can stand in for its grid; `tableDisplay`, `tablePressAction` and
  `useTableActions` serve both.
- Maestro flows reach New bill by its label in the bar (`new-bill.yaml`)
  and tell a table's state by the tile's label and the bar's summary
  (`flows/tables-overview/`).

## Enforced by

- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > home's areas (navigation/0016) > everything is each area with tables, in order, then the tables in none`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > home's areas (navigation/0016) > a chip shows one area, or no tables for the bills on no table`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > home's areas (navigation/0016) > a chip whose area is gone or empty falls back to everything`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > home's areas (navigation/0016) > without areas holding tables there are no chips and one grid`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > home's areas (navigation/0016) > the chip a device picked is written and read back as it was`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > a free table shows its seats, and a press starts a bill on it`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > an occupied table shows its amount, time open and pieces, and a press opens its bill`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > several bills sum up, count on a badge, and a press shows them all`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > a payment under way turns the tile to paying, its badge over the count`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > a bill open 2 hours warns and 12 hours alarms`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > bills in two currencies have no amount`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a bill's row > names a bill by its label or number, with its pieces and time open`
- `apps/native-app/src/theme/themes.test.ts > a table's tile fills keep its text readable, in both themes`

No unit test renders the page, the sheet or the panel: `PosOverviewPage`
reads `salesAreas`, `tableDisplay` and `useTableActions` (whose press is
`tablePressAction`), which review keeps so; the Maestro flows under
`apps/native-app/e2e/flows/tables-overview/` walk the phone's layout.
