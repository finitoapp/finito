# 0010 Finito: a reservation opens in the day's side column on a wide window

Status: superseded by navigation/0011
Date: 2026-11-30

## Context

On a wide window a detail opens beside the root it was chosen from
(navigation/0004), the two side by side in web's column, halved: each
about 576 px, centred. The reservations' day is drawn differently there: it
takes the whole window, its timeline across it beside a 400 px side column
of what needs a look, what waits for approval and the day's list. Opening a
reservation, or starting a new one, put the day back into a narrow half:
the timeline shrank and moved, the lists moved above it, and on a desktop
monitor the window's sides went empty, every time a reservation opened or
closed.

## Decision

Finito alone, the reservations alone.

- **The detail takes the side column.** From 961 px, a reservation
  (`/reservations/:reservationId`) and a new one (`/reservations/new`) open
  at the window's right edge, in a column as wide as the day's side column
  (400 px of content, padded as any screen), and the day keeps the rest of
  the window, as wide as it is with none open (`sideDetailWidths`,
  `src/core/master-pane.ts`).
- **The day keeps its place.** Its day bar, buttons and timeline stay where
  they are, the timeline as wide as before; the lists the side column held
  move under the timeline while a reservation is open, and back when it
  closes. Where the day bar and the buttons no longer fit in one row (a
  window under about 1130 px), the buttons wrap under it.
- **The open one is marked** on the timeline, its block in the text's color,
  as its row in the lists is tinted.
- Every other root keeps the halved column; a root joins this one by an
  entry in `sideDetailWidths` and a side column of its own of that width.

## Alternatives considered

- **The form in a dialog over the day**, as finito-backup edited a
  reservation: a pattern no other screen of Finito uses on a wide window, a
  second way to the same form beside the phone's screen, and a deep link
  that would have to open the dialog over the day.
- **The halved column spread over the window** (two thirds and one third):
  cheaper, but the day would still change its layout on every open.

## Consequences

- The route, Back, the phone and a narrow window are unchanged; only the
  wide window's split differs, so a reservation still opens "beside the
  day" (navigation/0009).
- The side column's width is defined once, in `sideDetailWidths`, and the
  day reads its side column's width from there, so the two cannot drift.

## Enforced by

- `apps/native-app/src/core/master-pane.test.ts > a detail in its root's side column (navigation/0010) > opens a reservation in the day's 400 px side column, every other detail in the halved column`

No test renders the split or the day's layouts: `app/_layout.tsx` reads the
width through `sideDetailWidthOf`, and `useDayLayout` in
`reservations-page.tsx` picks the day's layout, which review keeps so.
