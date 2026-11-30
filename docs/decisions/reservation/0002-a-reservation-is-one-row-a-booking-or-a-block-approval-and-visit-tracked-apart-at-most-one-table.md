# 0002 A reservation is one row: a booking or a block, approval and visit tracked apart, at most one table

Status: accepted
Date: 2026-11-30

## Context

finito-backup kept a reservation in three tables sharing one id: a root
`reservation` (kind, table, note, start and end) and a detail table each
for a booking (guest, party size, contacts, statuses, source) and a block
(a label). An edit that switched the kind tombstoned one detail row and
wrote the other. It tracked a booking on two axes, approval
(pending/approved/rejected) and service (upcoming/seated/no-show/completed),
and gave a reservation one optional table.

Evolu merges a row column by column, the last write of each column winning.
Devices of one account edit offline: one seats a guest while another edits
the note.

## Decision

A reservation is one `reservation` row (`reservation.ts`).

- **Booking or block.** `kind` is `booking` or `block`, chosen once on
  creation; `saveReservation` never writes it again. A block shares every
  column but the booking's, which it leaves `null`, and always has a table;
  its label is `name`, as a booking's guest is.
- **Two axes, a column each.** `approval` is `pending`, `approved`,
  `rejected` or `canceled`, `canceled` being the guest calling off an
  approved booking; `visit` is `upcoming`, `seated`, `completed` or
  `noShow`. `setReservationApproval` writes the approval and its
  `statusReason`, `setReservationVisit` the visit, and nothing else; a save
  writes neither. A booking staff enter starts `approved` and `upcoming`.
- **At most one table.** `tableId` is one of the app owner's tables or
  `null`, which a booking may be.
- **Source.** `manual`, `phone` or `web`. Nothing writes `web` yet; it is
  there so this version reads the bookings a later online booking writes.
- **Times** are epoch ms, compared with now and cut into days on the
  device's clock, as offers' are (offer/0004).
- **Reading.** `decodeReservation` turns a row into a booking or a block and
  leaves out one it cannot read, such as a kind or status a newer version
  wrote, rather than failing the screen.

## Alternatives considered

- **finito-backup's three tables**: a join for every read, and a kind change
  that tombstones and writes rows across tables, which two devices can
  leave half done. A block differs from a booking by columns left empty.
- **One status column**: seating a guest on one device and canceling on
  another would overwrite each other, and a canceled booking's no-show
  history would be lost. finito-backup used `rejected` or a delete for a
  cancellation.
- **Several tables per reservation**: not needed by any merchant yet; a
  `tableIdsJson` column can replace `tableId` later.

## Consequences

- A new reservation status is a new enum member; an older version skips the
  rows that carry it until it updates.
- A block keeps the booking columns in its row, always `null`.

## Enforced by

- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > a new booking starts approved and upcoming, a block with no booking columns`
- `packages/core/src/modules/reservation/reservation-actions.test.ts > reservation actions > a status change writes its own column only, and a save keeps both statuses`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > decodeReservation > reads a booking and a block, dropping the columns a block leaves empty`
- `packages/core/src/modules/reservation/reservation-utils.test.ts > decodeReservation > skips a kind or a status a newer version wrote, and a booking missing its party size`
