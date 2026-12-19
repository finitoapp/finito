# 0013 Finito's menu marks the active tab with one gold pill

Status: accepted
Date: 2026-12-19

## Context

Finito's menu marked the active tab in two ways. The phone's bar put it on
a solid gold pill (`primary`) under a dark icon, as Linky's `TabBar` does.
The wide window's rail tinted a 64 px square with the soft accent
(`accent`, gold at 14 %) under an olive gold icon (`accent-text`). On the
rail's white the tint was faint, so the chosen section was hard to see
from a step away, for example on a terminal standing on the counter. A
color study (mockups on a design canvas, 2026-12-19) compared the menu
drawn on the page color, on the logo's dark brown and on a gold tint.
Then it kept today's surface and varied only the active mark. The owner
chose the solid gold pill.

## Decision

- **The surface stays the menu's own.** The bar and the rail stay on
  `nav-bar`, white on the light page and the nav veil on the dark one,
  set off by the block edge (design/0003), as cards are.
- **One active mark at every width.** The rail's active entry is the bar's
  pill: solid `primary` under a `primary-foreground` icon, in light and
  dark alike. A rail entry is a 56 × 44 pill, 8 apart, with a 20 icon,
  the bar's icon size, and the bar keeps its 12-round pill (design/0016
  narrows this: every entry is a 12-round square, the bar's 44 and the
  rail's 48, each with a 22 icon, on a 72 rail).
- **Hover and press stay neutral.** An inactive entry fills with
  `neutral-soft` under a pointer or a finger. The active one takes no
  fill.
- **The notification dot is the gold ink.** On an inactive entry it is
  `accent-text`, because the light gold `primary` barely shows on white.
  On the active pill it is `primary-foreground`.

## Alternatives considered

- The menu on the page color, set off by its edge alone. On a phone the
  bar ran into the white cards scrolling under it.
- The menu in the logo's dark brown. It carries the brand strongly, but
  it is a heavy band along a light phone's bottom edge.
- A dark pill with a gold icon. It is the sharpest mark on white, but it
  vanishes on the dark page, so the active color would differ by theme.
- Keeping the soft accent and using it on the bar too. It is the quietest
  option, but it is the faint mark this decision replaces.

## Consequences

The rail's entries are shorter (44 instead of 64; 48 since design/0016),
so more tabs fit above Settings on a short window. Gold on white has little contrast as a fill
(about 1.6 : 1), so the active entry reads by its shape and its dark icon,
not by its edge. A keyboard focus ring and a drawn tooltip were in the
mockups but are not built: the PWA keeps the browser's `title` tooltip.

## Enforced by

- `apps/native-app/src/components/menu-nav.test.ts > the bar and the rail keep the menu's own fill and mark the active tab with one gold pill (design/0013)`
