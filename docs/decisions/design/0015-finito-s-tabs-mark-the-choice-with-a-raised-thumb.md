# 0015 Finito's tabs mark the choice with a raised thumb

Status: accepted
Date: 2026-12-19

## Context

The kit's `Tabs` drew the selected segment as a solid gold pill on a grey
track rimmed by the control edge. The owner said it does not fit the rest
of the app, first on the EET page's "Komu spropitné patří" switch. Gold now
marks the menu's active tab (design/0013), and filter chips mark their
selection in ink (design/0014). A gold pill in the middle of a settings
screen competed with the menu and read as a button, not as a choice. A
study on a design canvas (2026-12-19) drew six looks of the same control,
light and dark, wherever Finito uses it: the home's mode and view switches,
the EET choices, the statistics card and the payment screen's methods. The
owner chose the raised thumb.

## Decision

- **The selected segment is a raised thumb.** A `tabs-thumb` block, white
  on the light page and `muted` (a grey a step above the track) on the
  dark one. It is rimmed by the block edge (`border-subtle`): it is a white
  block on a grey ground, as a card on the page is, not a field sunk into
  a block, and the control edge's 8 % all but vanished on the track. The
  edge is drawn around the thumb's fill rather than over it, so it
  composites over the track: over the thumb's own white, 12 % of the ink
  came out the track's own grey and the edge could not be seen. It
  casts no shadow, as no kit block does. It slides as the pill did.
- **Its label is the ink.** The selected label is `color`, semibold. A
  trigger drawing its own content (the payment methods' icons and name,
  the sales plan's view icons) colors it `color` while selected.
- **The list is a control's height.** 40, as the kit's buttons and fields
  (design/0007), up from 36, so the thumb is 34. A list given its own
  height (the payment screen's methods, `control.lg`) keeps it.
- **A pill.** The track, the thumb and each trigger stay fully round.
- **The track draws no edge.** It stays the `neutral-soft` fill. The
  thumb's edge is what sets the choice off.
- The `line` variant (Activity's tabs) keeps its gold underline, and the
  menu keeps its gold pill. `SlidingPill` draws the gold by default, and
  the thumb with `tone="thumb"`.

## Alternatives considered

- An ink thumb, like the selected filter chip. It is one sign for
  "selected" across the app, but it is the heaviest mark on a settings
  screen.
- A tinted segment with a gold rim, like a selected choice card. The gold
  stays, but it is faint on the light page.
- An underline with no track, like Activity. It is the lightest, but for two
  settings choices it reads as navigation.
- A track shaped like a form field (12 round, 40 high). It fits the forms,
  but it breaks from the pill shape of every other kit control.

- A control's 12-round corner (the thumb 9), as a button or a field. It was
  tried on the running app, and the owner kept the pill.

## Consequences

Every default-variant `Tabs` changes at once: the home's mode and view
switches, the payment screen's methods, the statistics, the Bitcoin wallets
and the EET choices. The committed doc and store screenshots predate the
look until they are regenerated.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a Tabs choice sits on the raised thumb, not the menu's gold (design/0015)`
