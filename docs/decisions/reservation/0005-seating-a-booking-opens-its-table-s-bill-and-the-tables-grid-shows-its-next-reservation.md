# 0005 Seating a booking opens its table's bill, and the tables grid shows its next reservation

Status: accepted
Date: 2026-11-30

## Context

A booking is seated at its table (reservation/0002), and what the staff do
next is take the guests' order: open the table's bill. The bill lives under
the app owner and the reservation under its own private owner
(reservation/0001); a bill already open on a table is reached from its tile
on home's tables grid, a new one started there with the table preselected
(navigation/0004).

The tables grid is where the staff stand all evening. Whether a free table
is booked for half past seven is what they need to know before seating a
walk-in there, and the day list sits a tab away.

## Decision

- **Seat opens the table's bill.** Once `setVisit` has written `seated` for
  a booking with a table, Finito opens that table's open bill, the one
  opened first when it has several, as its tile opens a bill; with none, it
  starts a new bill on the table, as the tile's New bill does
  (`seatBillParams`). The day list's Seat and the visit picked on the
  reservation's screen both seat through `useReservationStatus`, so both do
  this.
- **Nothing links the two.** The bill records no reservation and the
  reservation no bill; seating only navigates.
- **Without a table, Seat only writes the visit**, and so it does when the
  booking's table has been deleted, which the day list shows as no table.
- **The tables grid names the next reservation.** While the account's
  reservations are switched on, each table's tile shows its next booking
  today (`nextReservationByTable`): the earliest not over yet that is not
  rejected, canceled, completed or a no-show, a seated one included, as its
  time, guest and party size; one waiting for approval is muted. Home reads
  today's reservations with one query for the whole grid, from today's
  midnight so it stays one query all day, and reads none, nor the
  reservation owner, while the switch is off.

## Alternatives considered

- **A `reservationId` on the bill, or a `billId` on the reservation**: one
  owner's row pointing into another's, for a link nothing reads yet; and a
  guest's party is often split across bills or joined to another table.
- **Seat starting a new bill every time**: a table someone already ordered
  at, such as guests who came early, would get a second, empty bill.
- **A query per tile**: the tiles are many, and each would be a live
  subscription; one query for the day keeps the grid to one round trip.

## Consequences

- Seating on a wide window leaves the reservation beside the day for the
  bill's screen; Back returns to it.
- A tile's line stays while the guests sit, until the booking is completed
  or its time is over.
- Payky's tables grid is unchanged; it has no reservations
  (reservation/0003).

## Enforced by

- `apps/native-app/src/features/reservations/seat-bill.test.ts > seating a booking > opens the table's open bill opened first, else a new bill on the table`
- `apps/native-app/src/features/reservations/seat-bill.test.ts > seating a booking > opens no bill without a table, or when its table is gone`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > nextReservationByTable > per table, the earliest booking not over yet that still stands`

No test renders Seat navigating to the bill or the tile's line:
`useReservationStatus` and `PosOverviewPage` read them through
`seatBillParams` and `nextReservationByTable`, and review keeps them so.
