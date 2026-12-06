# 0018 Finito: Sales home shows an area's plan instead of its grid when chosen on the device, its unplaced tables listed under it

Status: accepted
Date: 2026-12-06

## Context

Tables are grouped into areas, each with a floor plan where a table may
have a place (catalog/0013, catalog/0014), and home's Sales mode shows
each area's tables as a grid of tiles (navigation/0016). Staff who seat
guests by the room find a table faster where it stands than in a grid
ordered by `sortOrder`. The owner reviewed mockups of an area's plan on
home (a phone with a grid/plan switch, zoom and a legend; a wide window
with the selected table's panel beside the plan) and agreed them. Many
venues will never draw a plan, and a table off the plan must still sell.

## Decision

Finito alone; Payky has no plans.

- **The switch.** While one area's chip is selected and at least one of
  its tables stands on its plan, placed within the room's walls
  (`planSection`, `standsOnPlan`), a Grid/Floor plan switch stands at the
  end of the chips' row on a phone and between the chips and the summary
  in a wide window's header. Everything, No table and an area none of
  whose tables stands on its plan show the grid and no switch:
  stacked plans of several areas would scroll a phone by whole rooms, and
  one switch per section would crowd the headings.
- **One choice per device** for every area, its view state
  (`payky.posTablesView`), the grid until changed. An area offering no
  plan shows its grid whatever the device chose, and the plan comes back
  when its chip is selected again.
- **The plan** takes the space the grid scrolled in: the room on its
  50 cm grid, its zones, and its placed tables by shape at their size with
  their chairs (`tableSize`, `chairPositions`), with no editing
  affordance. A table reads as its tile does, from `tableDisplay`: the
  tile's fill for free, occupied or being paid (a free one the neutral
  fill within its edge, standing on the room's white), its name (its last
  word when the name would not fit), then its amount, short detail (time
  open, a reservation's time or how soon, seats) in its tone and an
  occupied table's reservation, as many as the table is big enough for;
  the count of bills or a payment on a badge at its corner.
- **Fitted and zoomed.** The room fits the box with a cell of margin for
  the chairs (`fitCell`); zoom steps 100, 150, 200 and 300 % and fit, a
  zoom keeping the middle of the box in place (`zoomedOffset`), and a
  zoomed plan pans by scrolling.
- **A press is a tile's** (navigation/0016, `useTableActions`): on a
  phone a press follows what the table holds (`tablePressAction`) and a
  long press shows its sheet; a wide window selects it into the side
  panel, ringed in the ink.
- **Unplaced tables still sell**: the area's tables without a place, and
  those placed past the walls of a room made smaller since (the plan's
  checks never block a save, catalog/0014), are tiles in a row under the
  plan, headed "Unplaced tables".

## Alternatives considered

- **A plan for each section of Everything**: rooms stacked on a phone, and
  a pan inside a page that scrolls.
- **A choice per area**: one more thing to remember per area for the rare
  venue that wants a plan in one room and a grid in another.
- **The plan by default once one exists**: every device would change under
  its staff the day someone draws a plan.
- **A legend under the plan** (the mockup's): the fills are the tiles' a
  switch away, and a phone's height goes to the unplaced tables.
- **Pinch to zoom and a drag that pans**: `react-native-gesture-handler`
  is not installed, and a pan responder over pressable tables would have
  to tell a press from a pan itself, as the editor's canvas does; native
  scroll views pan and cancel a press for free.

## Consequences

- The plan editor's canvas and home's plan draw the room, zones, chairs,
  surface and zoom from `features/shared/floor-plan.tsx`; Settings'
  previews keep their SVG (`plan-drawing.tsx`).
- The plan of the area last shown loads its zones with home's other
  queries; a chip switched to another area loads them in the plan's box.
- A zoomed plan pans along one axis at a time on Android (a horizontal
  scroll view in a vertical one); the web pans both at once.

## Enforced by

- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > an area's plan (navigation/0018) > is offered for the one area a chip shows once one of its tables has a place`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > an area's plan (navigation/0018) > is not offered for everything, no table, or an area with no table placed`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > an area's plan (navigation/0018) > a table placed past the walls of a room made smaller stands off it, listed with the unplaced`
- `apps/native-app/src/features/terminal-home/sales-areas.test.ts > an area's plan (navigation/0018) > the grid or plan a device chose is written and read back as it was`
- `apps/native-app/src/features/terminal-home/plan-viewport.test.ts > home's plan box (navigation/0018) > fits the room and its margin for chairs into the box, by the tighter side`
- `apps/native-app/src/features/terminal-home/plan-viewport.test.ts > home's plan box (navigation/0018) > a zoom keeps the middle of the box where it was`

No unit test renders the plan: `SalesPlan` draws each table from
`tableDisplay` and presses it through `useTableActions`, as the tile does
(navigation/0016), which review keeps so; the Maestro flow
`apps/native-app/e2e/flows/tables-overview/area-plan.yaml` switches an
area to its plan and opens a table from it.
