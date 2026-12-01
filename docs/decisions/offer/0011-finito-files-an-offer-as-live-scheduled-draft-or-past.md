# 0011 Finito files an offer as live, scheduled, draft or past

Status: accepted
Date: 2026-12-01

## Context

The list of offers was one list, newest first (`offersQuery`). Once menus
are repeated day after day (offer/0010), it fills with yesterday's, and the
merchant cannot tell at a glance what guests see now, what goes up later
and what still waits to be published.

## Decision

`offerGroup` files each offer in one of four groups, read from its status
and validity at `now`:

- **live**: published and within its validity now, by `isOfferLive`
  (offer/0007), so a site whose form picks it shows it now.
- **past**: its end has gone by, whether it was published or not. A draft
  whose day is over is done with, not waiting for work.
- **draft**: any other draft, whatever its validity.
- **scheduled**: any other published offer. Being published and neither
  live nor past, it can only start later; a published offer with no
  validity is always live, so it is never scheduled.

## Alternatives considered

- **Grouping by status only**: a published menu from last week would sit
  beside today's, and the site already hides it.
- **Hiding past offers**: they are what "repeat tomorrow" and duplicate
  start from, so they stay listed.

## Consequences

- The group changes with time alone: a list showing it reads `now` again
  as the time passes, as "on the site now" does.

## Enforced by

- `packages/core/src/modules/offer/offer-utils.test.ts > offerGroup > files an offer as live, scheduled, draft or past`
