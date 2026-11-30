# 0009 Finito: reservations take a tab after Activity once switched on

Status: accepted
Date: 2026-11-30

## Context

Reservations, the table bookings the staff take (reservation/), are switched
on per account (settings/0009), as the website and the offers are, and the
staff come back to them all day: to see who is coming tonight, to approve a
booking, to seat a guest. Finito's tabs are the places a merchant returns to
(navigation/0004, navigation/0006); navigation/0007 and navigation/0008 gave
the website and the offers a tab each, behind their switches.

## Decision

Finito alone; Payky has no reservations (reservation/0003).

- **Reservations is a tab** right after Activity, before Website and Offers,
  its root screen `/reservations`, behind `sell`. It is daily work, closer
  to the sales history than to the website. The bar and the rail draw it
  only while the account's reservations switch (`reservationEnabled`) is on,
  and never in a demo account.
- **Switched off, `/reservations` redirects home**, as `/website` and
  `/offers` do, and so do its screens.
- **A reservation, `/reservations/:reservationId`, and a new one,
  `/reservations/new`, open beside the day** from 961 px (navigation/0002),
  behind `sell` too. The day shown is held apart from the screen, so the
  tab and the pane beside a reservation show the same day.
- **The tabs navigator always holds the screen**
  (`app/(menu)/reservations.tsx`); only the bar and the rail hide its entry,
  `menuTabFeatures` naming its switch and `useMenuTabs` reading it.

## Alternatives considered

- **A mode of home, beside the keypad and the tables grid**: home's modes sell
  (navigation/0004), and a booking for next Friday is not a sale.
- **After Offers**: the tab the staff open most among the switched ones would
  sit furthest from Activity.

## Consequences

- With every switch on, the phone bar holds seven entries, Home and six
  tabs, one more than navigation/0008 counted; on a narrow terminal the
  labels may need to shorten.
- While the settings that hold the switches load (an account switch), the
  bar and the rail draw the tabs without Reservations, Website and Offers.

## Enforced by

- `apps/native-app/src/core/menu-routes.test.ts > the reservations' tab (navigation/0009) > draws Reservations after Activity only while it is switched on, before Website and Offers`
- `apps/native-app/src/core/menu-routes.test.ts > the reservations' tab (navigation/0009) > makes /reservations the root of its tab under the sell permission, a reservation beside it`
- `apps/native-app/src/core/menu-routes.test.ts > the tabs' root screens stay mounted (navigation/0006) > keeps every root screen in the menu's tabs navigator and nothing else`
- `apps/native-app/src/core/menu-routes.test.ts > the tabs' root screens stay mounted (navigation/0006) > orders the navigator's screens as the tabs, home first, where Back returns`

No test renders the bar against the switch or the redirect of
`/reservations`: `useMenuTabs` and `ReservationsPage` read the switch through
`useFeatureEnabled`, which is off in a demo account, and review keeps them so.
