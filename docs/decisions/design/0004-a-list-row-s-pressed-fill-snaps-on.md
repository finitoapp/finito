# 0004 A list row's pressed fill snaps on

Status: accepted
Date: 2026-12-05

## Context

Finito's kit fades a pressed fill in on the `fast` transition
(`apps/native-app/src/theme/animations.ts`, CSS transitions on the PWA).
On Android, Tamagui gives every view with a transition an animated view,
which costs JS time when it mounts. At the end of each fade, React Native
re-renders that view to commit the final value.

`VerticalNavRow` draws every row of a list: the payments and bills in
Activity, Settings, and the catalog. A finger that starts a scroll first
presses the row under it, so every swipe fades one fill in and back out.
On a PAX A920Pro, the Hermes profile of ten swipes on the payments list
(median of 4 runs) took 7.4 s of JS time with the fade and 5.3 s without it.
Mounting the next page of rows was about 29 % cheaper, and so was the
scrolling between page loads.

A row opens its screen as soon as it is tapped, so the next screen covers
most of the 150 ms fade before anyone sees it.

## Decision

A list row's pressed fill (`VerticalNavRow`) snaps on and off with no
transition. Every other pressable in the kit keeps the fade (buttons,
toggles, chips): there are few of them on a screen, and the press is the
point of the interaction.

## Alternatives considered

- Keep the fade on rows: it costs about a third of a list's scrolling time
  on the slowest terminal Finito runs on.
- Android's native ripple (`android_ripple`): it costs no JS time, but it
  draws a different look from the kit's neutral fill, and the PWA has no
  equivalent.
- Give a row its transition only after the first press: Tamagui's animated
  path would still sit on every row that has been touched, and the result
  is unmeasured.

## Consequences

Rows answer a press with an instant fill, on the PWA too. A list row added
outside `VerticalNavRow` should follow the same rule.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a list row's pressed fill has no transition`
