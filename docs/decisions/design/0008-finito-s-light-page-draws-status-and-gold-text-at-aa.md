# 0008 Finito's light page draws status and gold text at AA

Status: accepted
Date: 2026-12-06

## Context

On the light page, text and icons in a status color washed out: a payment's
"paid twice" badge, an open bill's icon, a pending EET sale, a warning
alert's icon. Web's palette (`palette.ts`, held to web's `index.css` by
`palette.test.ts`) draws them in Tailwind's 500s, which read 1.9:1
(`warning`, yellow), 2.5:1 (`success`, emerald) and 4.4:1 (`info`, violet)
on white, less on their own tints. The gold did the same: a selected
toggle's label, a choice card's check, a link button and the icons drawn in
`primary` were the flyer's mustard (3.1:1) or the accent itself (1.9:1).

## Decision

- **Status colors.** The light theme takes the same families' 700s as
  `warning`, `success` and `info` (`lightStatus` in
  `apps/native-app/src/theme/themes.ts`): AA as text on a card and on their
  own `-10` tints, which stay the 500s'. `destructive` already passes. The
  dark page keeps web's.
- **Status fills.** A status color drawn as a fill (a row's stripe, a
  status dot, the paid screen's disc under its `success-foreground` check)
  stays web's 500 on both pages, as `warning-fill`, `success-fill` and
  `info-fill`: the deeper tones turned a stripe brown and hid the paid
  screen's dark check in its disc.
- **Gold as text.** `accent-text` on the light page is an olive gold that
  holds the accent's hue at AA on white and on the accent's tint (about
  6:1), and on a table's gold and info fills (navigation/0016). Gold text
  and icons draw `accent-text`, never `primary`, which is
  the fill: the selected toggle, the link button and badge, and the icons
  that drew `primary`.

## Alternatives considered

- **Separate `*-text` tones beside each status color**, the base kept for
  text: some fifty text and icon call sites to move, where the fills are a
  handful.
- **Changing `palette.ts`**: it mirrors web's palette by test; Finito's
  page already overrides it here, as design/0006 does for secondary text.

## Consequences

A status color is no longer web's on the light page, and the light gold
text is darker than the flyer's. A new status color added to the light
page needs its own AA tone here.

## Enforced by

- `apps/native-app/src/theme/themes.test.ts > light status colors and the gold ink meet AA as text on a card and their tint`
