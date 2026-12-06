# 0008 A reservation within 30 minutes reads how soon, in gold, on its table

Status: accepted
Date: 2026-12-06

## Context

Home's tables grid names each table's next reservation today, its time,
guest and party size, muted while it waits for approval (reservation/0005).
Read at a glance, "19:30 · Novák · 4" at 19:10 looks like any other
evening booking, and a walk-in is seated at a table that is needed in
twenty minutes. The agreed tile design marks a near reservation.

## Decision

Finito alone.

- **From 30 minutes before its start until it starts**, a table's next
  reservation reads how soon ("in 20 min"), bold in the gold
  (`accent-text`), on a free table as its line and on an occupied one on
  its own line under the time open (`reservationDetail`,
  `RESERVATION_SOON_MS`). A pending one too: it holds the table as well.
- Before that, and once it has started, it reads as reservation/0005 has
  it. The time, guest and party size stay in the tile's label, and in the
  table's sheet and panel.
- A free table names its reservation before an empty bill on it
  (navigation/0017) or its seats.

## Alternatives considered

- **A countdown on every reservation**: "in 3 h 20 min" says less than its
  time does.
- **Only approved bookings**: a pending one still holds its table.
- **Turning the whole tile gold**: gold is an occupied table's fill
  (navigation/0016).

## Consequences

The tile changes as the 30 s clock of home ticks; a booking turns to
"in 30 min" up to half a minute late.

## Enforced by

- `apps/native-app/src/features/terminal-home/table-display.test.ts > a reservation soon (reservation/0008) > within 30 minutes of its start reads in gold how soon`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a reservation soon (reservation/0008) > once started reads as any other`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a reservation soon (reservation/0008) > on an occupied table reads on a line of its own, under the time open`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a reservation soon (reservation/0008) > is named before an empty bill on the table`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > a table's tile (navigation/0016) > a free table names its next reservation, muted while it waits for approval`
