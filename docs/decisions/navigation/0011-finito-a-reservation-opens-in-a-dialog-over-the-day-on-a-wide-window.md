# 0011 Finito: a reservation opens in a dialog over the day on a wide window

Status: accepted
Date: 2026-11-30

## Context

navigation/0010 opened a reservation in the day's side column, so the day
kept its place. It still moved the lists under the timeline while one was
open, it needed the day bar and the buttons to wrap on a narrower window,
and the side column's width had to match the day's own. The timeline is
becoming where a booking starts (a tap on free time, reservation/0007) and,
later, where one is moved: a booking is a short task with a clear end, saved
or dropped, over a day that should not change under it.

## Decision

Finito alone, the reservations alone. Supersedes navigation/0010.

- **A dialog over the day.** From 961 px, a reservation
  (`/reservations/:reservationId`) and a new one (`/reservations/new`) open
  in a card centred over the day under a scrim (`dialogDetailWidths`,
  `src/core/master-pane.ts`; drawn by `DetailFrame`,
  `src/components/app/detail-frame.tsx`): 480 px wide, a booking's 920 with
  its form beside its status and what needs a look
  (`useDetailDialogWidth`), as tall as its screen up to the window's
  height. It looks as the kit's `AlertDialog`: the popover's fill, fading
  and growing in, the screen's cards drawn flat on it. Its header is a
  dialog's, the title and a close button, still above the scrolling
  content and never fading as a screen's header does; its actions, Save and
  a saved one's Delete, are pinned in a footer under the content
  (`ScreenDialogHeader`, `ScreenDialogFooter`, `src/components/screen.tsx`). The day stays as it is with none open, its timeline
  beside its side column; the open reservation is marked on the timeline and
  in the lists behind the scrim.
- **Still a route.** The detail is the same screen as on a phone, where it
  stays a screen of its own: a link opens it, Back closes it, and the root
  layout keeps the navigator mounted whichever way it is drawn. A tap on the
  scrim, and Escape on the web unless a sheet is open over the dialog, close
  it to the day.
- **The rail stays usable** beside the scrim; a tab chosen there leaves the
  dialog as any detail is left.
- Every other root keeps the halved column (navigation/0004); a root joins
  this one by an entry in `dialogDetailWidths`.

## Alternatives considered

- **The side column of navigation/0010**: the day still rearranged its lists
  and wrapped its buttons around the open reservation.
- **A dialog held in the page's state** rather than a route: a second way to
  the same form beside the phone's screen, no link to a reservation (a later
  notification of an online booking needs one) and no Back.

## Consequences

- A dialog hides the timeline while a booking is written, so the table
  picker says which tables are taken at the chosen time (reservation/0007).
- Switching to another reservation takes closing the dialog first.
- The kit's sheets (the table picker) open over the dialog as over any
  screen.

## Enforced by

- `apps/native-app/src/core/master-pane.test.ts > a detail in a dialog over its root (navigation/0011) > opens a reservation in a 480 px dialog over the day, every other detail in the halved column`

No test renders the dialog: `app/_layout.tsx` reads its width through
`dialogDetailWidthOf` and draws the stack in `DetailFrame`, whose two views
stay the same in every mode, which review keeps so.
