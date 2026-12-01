# 0012 Finito: a dialog is a centered card on a wide window

Status: accepted
Date: 2026-12-01

## Context

The native kit's dialog (`ui/dialog`) was a bottom sheet at every width, at
most 640 wide on a tablet; `ui/select` and `ui/combobox` open their lists in
it. On a wide window, where the rail replaces the bar (navigation/0002) and
a reservation opens in a dialog over the day (navigation/0011), the table
picker slid up from the window's bottom edge over that centred dialog: two
patterns on top of each other. Web's dialog is a centred card
(`apps/web-app/src/components/ui/dialog.tsx`), as the kit's own
`ui/alert-dialog` already is.

## Decision

Finito alone; Payky's web dialog is unchanged.

- **From 961 px**, the width the rail shows from (`menuSidebarMinWidth`), a
  dialog is web's centred card, drawn as `ui/alert-dialog` draws its own:
  Tamagui's `Dialog`, at most web's `sm:max-w-sm` (384) wide, 24-round on
  the popover's fill, fading and growing in over a fading overlay, closed
  by a tap on the overlay or Escape unless the dialog says it must not be
  (`dismissOnOverlayPress`), and by Android's back button.
- **Below it**, on every phone and a narrow window, it stays the bottom
  sheet it was.
- Every dialog of the kit follows it, the lists of a select and a combobox
  included; their content is the same in both.

## Alternatives considered

- **Tamagui's `Adapt`**, a `Dialog` that renders as a `Sheet` under a media
  query: the kit's sheet mounts until it has slid out, follows the keyboard
  and sizes to its content, which an adapted sheet would have to rebuild; a
  switch by the window's width keeps the sheet as it is.
- **The sheet on a wide window too**: the two patterns over each other
  above.

## Consequences

- A window resized across 961 px with a dialog open draws it the other way,
  its content mounted afresh.
- A dialog over the reservation's (navigation/0011) draws its cards as
  cards: each kit dialog sets `CardContext`'s `flat` back off, as the portal
  keeps the context of the screen it opens from.

## Enforced by

- `apps/native-app/src/components/ui/dialog.test.ts > a dialog is a centered card from the width the rail shows at, a bottom sheet below it (navigation/0012)`
