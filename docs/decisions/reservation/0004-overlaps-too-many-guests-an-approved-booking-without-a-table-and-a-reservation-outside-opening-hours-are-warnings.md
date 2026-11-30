# 0004 Overlaps, too many guests, an approved booking without a table and a reservation outside opening hours are warnings

Status: superseded by reservation/0006
Date: 2026-11-30

## Context

finito-backup warned of three things on its reservations screen: two
reservations overlapping on a table, a party larger than its table's seats,
and an approved booking without a table. Its editor refused to approve a
booking without a table; its quick buttons did not.

Devices of one account write offline and sync later (reservation/0002). Two
of them can each book the last free table for eight o'clock, and each write
was valid where it was made. A business also takes a booking outside its
opening hours now and then, for a private event.

## Decision

None of these refuses a write; the screens warn of them.

- `reservationIssues` finds an **overlap** of two reservations on one
  table, blocks included, where ends that touch are no overlap; a booking
  whose **party is larger** than its table's `seatCount`, never at a table
  with no count; and an **approved, upcoming booking without a table** that
  is not over yet.
- A **rejected or canceled** booking holds no table and raises none of them.
- `outsideOpeningHours` says a reservation does not fit inside one of the
  opening intervals of the day it starts on (`openingHoursOn`,
  opening-hours/0002), on the device's clock; one running past midnight is
  always outside, as no opening interval crosses it.
- `saveReservation` refuses only a reservation that does not end after it
  starts, which no device can write validly.

## Alternatives considered

- **Refusing on write**, as finito-backup's editor did: a refusal on one
  device cannot stop the same state arriving from another, so the screens
  have to show it anyway, and a merchant who means it, such as for an
  event, would have no way to write it.

## Consequences

- A merchant can save every state the warnings name; what to do about one
  is theirs.
- The day list and the reservation screen must show these warnings, and
  read the opening hours only while they are switched on (opening-hours/0004).

## Enforced by

- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > two reservations holding one table at once overlap, a block included`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > ends that touch, other tables, and rejected or canceled bookings do not overlap`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > a party larger than its table's seats, never at a table with no count`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > an approved, upcoming booking not over yet without a table`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > outsideOpeningHours > fits inside one of the day's intervals, ends that touch included`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > outsideOpeningHours > is outside across a gap, past closing, past midnight, or on a closed day`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > save takes an overlap, a party too large and an approved booking without a table, which only warn`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > save refuses a reservation that does not end after it starts`
