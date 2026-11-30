# 0003 Only Finito keeps reservations, behind sell, from their tab once switched on

Status: accepted
Date: 2026-11-30

## Context

Reservations are table bookings the staff take by phone or in person
(reservation/0001), not something every business wants, so they are switched
on per account (settings/0009), as the website and the offers are
(business-site/0007, offer/0004). They are daily work at the tables, done by
the same staff who open bills there. A demo account never syncs
(demo-data/0001).

## Decision

Finito alone keeps them. An account switches them on under Settings → About
→ For developers → Experimental features (`reservationEnabled`), apart from
the other switches, and works with them from their Reservations tab
(navigation/0009). Payky's web app has no such screen or switch; the
ui-parity map lists the reservation screens as Finito's only.

- **Behind `sell`.** The tab, a new reservation (`/reservations/new`) and a
  reservation's screen (`/reservations/:reservationId`) need the permission
  the bill needs, no new one and no change to the presets (access/0012).
- **Sync, while switched on.** `reservationOwnerAtom` derives the account's
  reservation owner and syncs it through the account's own backends
  (reservation/0001). `AppEvoluConsumers` reads it (`ReservationOwnerSync`,
  `app-background-jobs.tsx`) only while the switch is on, so a booking saved
  offline still leaves once the device is back online after the staff moved
  on, and an account switch releases the previous account's owner.
- **Switched off, the data stays.** Nothing is deleted or unsynced on
  purpose: the tab leaves the bar and the rail, `/reservations` and its
  screens redirect home, and switching back on finds every reservation as it
  was left.
- **A demo account** has no reservations: its switches read as off, so it
  has no tab, and it syncs no reservation owner.
- **The day list** cuts days on the device's clock (`startOfDay` and the next
  midnight), lists the day's reservations by start, the bookings waiting for
  approval on any day ahead, and the warnings of reservation/0006, and offers
  one step by a booking's state: approve or reject one waiting, seat an
  approved one or mark it a no-show, complete a seated one. Rejecting asks
  for an optional reason.
- **A booking the staff enter starts approved and upcoming**
  (`saveReservation`); its approval and visit are changed on its screen, each
  written as it is picked, apart from its details, which are saved together.

## Alternatives considered

- **A permission of its own**: one more switch in every preset for a screen
  the staff who seat guests need anyway. `sell` already guards the tables'
  bills.
- **Deleting the reservations when switched off**: the switch says what the
  app shows, as for the offers; erasing guests' data is its own step
  (reservation/0001), not a side effect of hiding a tab.
- **Payky's web app too**: the core module is shared, so a Payky screen can
  follow; v1 is Finito's, as the website and the offers are.

## Consequences

- The switch is account data, so every device of the account shows the tab
  once one of them switches it on.
- An owner whose sync started keeps syncing until the account switches or
  the app starts again, though nothing writes under it once switched off.
- A day spans 23 or 25 hours across a daylight saving change, and a
  reservation that crosses midnight shows on both days.

## Enforced by

- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the reservation owner syncs only while the account's reservations switch is on`
- `apps/native-app/src/atoms/reservation.test.ts > the reservation owner > a demo account, or one with every backend off, syncs nothing`
- `apps/native-app/src/atoms/reservation.test.ts > the reservation owner > an account switch releases the previous account's reservation owner`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches reservations apart from the other features`
- `apps/native-app/src/core/menu-routes.test.ts > the reservations' tab (navigation/0009) > draws Reservations after Activity only while it is switched on, before Website and Offers`
- `apps/native-app/src/core/menu-routes.test.ts > the reservations' tab (navigation/0009) > makes /reservations the root of its tab under the sell permission, a reservation beside it`
- `apps/native-app/src/features/reservations/reservation-day.test.ts > a reservation's day and times > a day runs from its midnight to the next one, on the device's clock`
- `apps/native-app/src/features/reservations/reservation-status.test.ts > a booking's state on the day list > offers one step by state, and none once it is over, rejected or canceled`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > a new booking starts approved and upcoming, a block with no booking columns`

That Payky has no reservations screen is structural: no web route or feature
imports the reservation module. No test renders the redirect of
`/reservations` or reads that a demo account's switches read as off for the
tab (`useFeatureEnabled`).
