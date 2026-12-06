# 0015 Finito: an area's plan editor takes the whole window beside the rail

Status: accepted
Date: 2026-12-06

## Context

An area's floor plan (catalog/0014) is edited at
`/settings/tables/plan/:areaId`, a setting under Settings like every other.
From 961 px a setting opens beside Settings, the two sharing the window at
0.88 : 1.12, and on the web both sit in web's column doubled (navigation/0002,
navigation/0004). The agreed design of the editor puts a palette of what can
be added on the left, the room in the middle and an inspector of the
selection on the right: beside Settings it would get about 640 px for all
three, the room a strip between two panels. The catalog editor met the same
problem and took the whole window (navigation/0014), which allows a detail to
join it by an entry in `fullWindowDetails`.

## Decision

Finito alone, the plan editor alone.

- **The plan editor takes the whole window beside the rail.** From 961 px,
  `/settings/tables/plan/:areaId` draws no root beside it
  (`fullWindowDetails`, `src/core/master-pane.ts`, read by `app/_layout.tsx`;
  a `[param]` segment there matches any one segment) and spreads over the
  window less the rail, on the web past web's column.
- **It lays itself out by its measured width**: from 900 px of its own the
  palette (260) and the inspector (300) stand beside the plan, below it the
  phone's layout, the plan over the screen with a sheet docked under it for
  the selection and a sheet for what can be added.
- It opens nothing over itself: the table's own form, which the phone's
  sheet links to, opens as any setting does.

## Alternatives considered

- **Beside Settings, as every setting**: the room between a palette and an
  inspector in about 640 px.
- **A narrow list of areas beside it** (navigation/0013's way): the areas
  are picked on the tables' screen, and 300 px of them would take room the
  panels need.

## Consequences

- On a wide window the rail is the way to the rest of Settings while the
  editor is open; Back returns to the screen it was opened from.
- The editor gets the window less the rail: about 880 px at 961, under the
  900 px its panels need, so a window that narrow edits as a phone does.

## Enforced by

- `apps/native-app/src/core/master-pane.test.ts > the plan editor over the whole window beside the rail (navigation/0015) > draws an area's plan editor alone, and no other screen of the tables`

No test renders the panes: `app/_layout.tsx` reads the route through
`isFullWindowDetail` and spreads `WebColumn` over the window with it, which
review keeps so.
