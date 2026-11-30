# 0006 A booking without a table warns only where the business has tables, and opening hours warn while switched on

Status: accepted
Date: 2026-11-30

## Context

reservation/0004 made overlaps, too many guests, an approved booking without
a table and a reservation outside opening hours warnings that never refuse a
write. This record supersedes it: it narrows the booking without a table and
says when the opening hours are read.

A business that has set up no tables, a café that takes a phone booking for
"four at seven", would see every booking it approves warned of as having no
table, with no table it could give it. A warning nothing can clear teaches
the staff to read past the list.

Opening hours are the account's own, switched on apart (opening-hours/0004),
and read from the opening hours owner. Until the merchant saves a week there
are none, and every day would read as closed.

## Decision

None of these refuses a write; the screens warn of them.

- `reservationIssues` finds an **overlap** of two reservations on one
  table, blocks included, where ends that touch are no overlap; a booking
  whose **party is larger** than its table's `seatCount`, never at a table
  with no count; and an **approved, upcoming booking without a table** that
  is not over yet, **only while the business has at least one table**.
- A reservation **outside the opening hours**: `outsideOpeningHours` says it
  does not fit inside one of the opening intervals of the day it starts on
  (`openingHoursOn`, opening-hours/0002), on the device's clock; one running
  past midnight is always outside, as no opening interval crosses it. The
  screens raise it only while the account's opening hours are switched on
  and a week is saved: the day list and the reservation's screen then read
  them as Finito's opening hours screen does, the day screen says under its
  day bar that the business is closed that day or shows its hours, and the
  wide window's timeline starts no later than the day opens. Switched off,
  they read neither the opening hours owner nor its queries.
- A **rejected or canceled** booking holds no table and raises none of them.
- `saveReservation` refuses only a reservation that does not end after it
  starts, which no device can write validly.

## Alternatives considered

- **Refusing on write**, as finito-backup's editor did: a refusal on one
  device cannot stop the same state arriving from another, so the screens
  have to show it anyway, and a merchant who means it, such as for an
  event, would have no way to write it.
- **A setting to silence the table warning**: one more switch for what the
  tables themselves already say; a business that adds its first table gets
  the warning back without being asked.
- **Closed when no week is saved**: every reservation would warn until the
  merchant fills in the hours, which says nothing about the bookings.

## Consequences

- A merchant can save every state the warnings name; what to do about one
  is theirs.
- A business with no tables gets no reminder to give a booking one; once it
  adds a table, every approved booking without one warns again.
- A block outside the opening hours, such as a private event, warns too.

## Enforced by

- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > two reservations holding one table at once overlap, a block included`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > ends that touch, other tables, and rejected or canceled bookings do not overlap`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > a party larger than its table's seats, never at a table with no count`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > an approved, upcoming booking not over yet without a table, where the business has tables`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > reservationIssues > a reservation outside the opening hours, while they are known`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > outsideOpeningHours > fits inside one of the day's intervals, ends that touch included`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > outsideOpeningHours > is outside across a gap, past closing, past midnight, or on a closed day`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > save takes an overlap, a party too large and an approved booking without a table, which only warn`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > save refuses a reservation that does not end after it starts`
- `apps/native-app/src/features/reservations/reservation-timeline.test.ts > the day's timeline > starts earlier still when the business opens before 08:00`

No test renders the screens reading the opening hours only while they are
switched on: `useOpeningHours` reads the switch through `useFeatureEnabled`
and returns `null` before any query while it is off, and review keeps it so.
