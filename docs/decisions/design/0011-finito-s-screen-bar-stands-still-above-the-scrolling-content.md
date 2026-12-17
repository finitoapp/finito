# 0011 Finito's screen bar stands still above the scrolling content

Status: accepted
Date: 2026-12-18

## Context

Finito's top bar (`FadeHeader`) was the first row of a screen's scroll and
copied web's: over the first 75 px it faded out while drifting up at 1/2.5
of the scroll speed, so a half-transparent title crossed the content under
it, and then it left with the back button. Activity's header and tabs
(`ScrollAwayHeader`) scrolled away the same way. The title was small and
muted. Mockups (current, A–D) compared it with standard bars; A was chosen.

## Decision

- **The bar stands still.** On every `Screen` the bar is drawn above the
  scrolling content (`ScreenBar`), which scrolls under it: back at the
  start, the title in the middle, actions at the end, as before.
- **A line marks scrolled content.** A 1 dp line in the kit's block edge
  tone (`ScrollEdge`) shows under the bar once anything has scrolled under
  it, and is gone at the top. It snaps on, without a fade.
- **A readable title.** The title is 15 bold in the text color, no longer
  13 in the muted one; the subtitle stays small and muted.
- **Tabs stand with their header.** Activity's header and tabs stand still
  over the screen under them (`FixedHeader`), with the same line; a day's
  sticky tab sticks right under them.

A screen in a dialog over a root (navigation/0011) keeps its dialog
header. Payky's web bar is unchanged.

## Alternatives considered

- **The title at the start** (Material's small top app bar): the centered
  title is fazole.fit's `TopBar`, which the kit follows.
- **The bar as a plain first row that scrolls away**: least code, but the
  title and back go with it.
- **A large title in the content with a slim bar** that takes a small
  title once it is gone: two titles to keep in step and a scroll threshold
  to watch.

## Consequences

The bar always takes its 40 px, so a scrolled screen shows that much less
of its content. The bar's controls are drawn by `Screen`, above
the providers of the page inside it, as a dialog's header already was.

## Enforced by

- `apps/native-app/src/components/screen-bars.test.ts > a screen's top bar neither fades nor moves with the scroll`
- `apps/native-app/src/components/screen-bars.test.ts > the line under a pinned bar snaps on at the first scrolled pixel`
