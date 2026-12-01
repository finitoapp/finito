# 0007 A tap on the timeline's free time starts a booking, and the table picker shows the tables taken

Status: accepted
Date: 2026-11-30

## Context

The timeline shows every table's day on a wide window (reservation/0003).
Staff taking a call look there for a free table and time, then had to type
both into a new booking by hand. Once a reservation opens in a dialog over
the day (navigation/0011), the timeline is hidden while the form is filled
in, and the table picker showed only names and seats.

## Decision

- **A tap on a row's free time starts a booking there**: at that row's
  table, none for the "No table" row, from the half hour under the tap on
  the day's wall clock, no later than 23:30 (`timelineSlotAt`). A tap on a
  reservation still opens it. The "New reservation" button stays for
  everything else, and for screen readers, which reach each row as one
  button.
- **The table picker shows the tables taken** at the times on the form: a
  table another reservation holds then (a block, or a booking not rejected
  or canceled; touching ends do not count) is tinted as needing a look and
  names the reservation and its times (`tablesTakenDuring`). It stays
  pickable: an overlap is a warning, never refused (reservation/0006). The
  reservation being edited never takes its own table.

## Alternatives considered

- **Taken tables left out of the picker**: staff seating two parties at one
  table on purpose, or fixing a mistake, could not pick it.
- **Dragging out a booking's length on the timeline**: later, with moving
  and resizing; a tap and the duration chips cover a new booking today.

## Consequences

- A tap in the past starts a booking in the past, as typing one does.
- The picker reads the reservations of the form's times each time it opens.

## Enforced by

- `apps/native-app/src/features/reservations/reservation-timeline.test.ts > the day's timeline > picks the half hour under a tap into a row, no later than 23:30`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > tablesTakenDuring > names the tables another reservation holds then, each by the earliest one`

No test renders the timeline's tap or the picker's tints; review keeps them
on `timelineSlotAt` and `tablesTakenDuring`.
