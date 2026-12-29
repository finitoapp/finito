# 0025 Finito's bill opens on favorites once there is one

Status: accepted
Date: 2026-12-29

## Context

Finito's bill opened on the whole catalog, so the items sold most often had
to be found on every bill anew. A merchant now picks them as favorites
(catalog/0023). The owner decided on 2026-12-28, over mockups of the bill,
where they show and who sees them, and that opening a bill must not get
slower.

## Decision

Finito alone; Payky's bill is unchanged.

- **The chip "Favorites"**, a star and its label, stands first among the
  bill's filters, before "All".
- **A bill opens on favorites once there is one, else on "All".** This is
  settled as the bill opens: a first favorite added later does not switch a
  bill already open.
- **A search covers the whole catalog.** While one is typed the grid and the
  chips show "All", and favorites come back once it is cleared.
- **With no favorite, only who may edit the catalog (`catalog`) sees the
  chip**, once the catalog holds an item. It opens an empty page with
  "Choose favorites". Everyone else sees no chip.
- **Only who may edit the catalog is offered the edit**: the button under
  the favorites and a long press on an item. Each asks for the permission
  before it acts, since a bill needs only `sell`.
- **Opening runs no extra query.** The favorites come out of the catalog the
  bill already holds in memory, and "All" is warmed in the background. The
  first tap on it finds it ready until something is written; after that the
  favorites stay on screen while it loads.

## Alternatives considered

- **The chip after "All"**, the bill opening on "All" as before: a tap more
  on every bill, for the items sold most.
- **Hiding the chip from everyone while there is no favorite**: nobody would
  learn that favorites exist.

## Consequences

- An item that is no favorite takes one tap more on a new bill, on "All" or
  its category, or a search.
- Staff who may not edit the catalog are not told that favorites exist until
  somebody picks one.

## Enforced by

- `apps/native-app/src/features/bill/bill-filter.test.ts > bill filter (navigation/0025) > a bill opens on favorites once there is one, else on all`
- `apps/native-app/src/features/bill/bill-filter.test.ts > bill filter (navigation/0025) > a search covers the whole catalog`
- `apps/native-app/src/features/bill/bill-filter.test.ts > bill filter (navigation/0025) > with no favorite the chip is offered only to who can edit the catalog`

No unit test renders the bill: that its favorites wait for no query of their
own is `bill-page.tsx`'s, which review keeps so.
