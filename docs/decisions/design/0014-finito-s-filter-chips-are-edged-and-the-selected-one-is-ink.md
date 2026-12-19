# 0014 Finito's filter chips are edged, and the selected one is ink

Status: accepted
Date: 2026-12-19

## Context

A filter bar's chips (a horizontal row of separate `outline` toggles: the
Prodeje filters, the tables' areas, the bill's categories, the
transactions' accounts) sat on `neutral-soft` with no edge (design/0003),
and the selected one took the soft gold tint under an olive label. On the
light page the chips read as grey blots rather than controls, and the
selected tint was faint, the same weakness design/0013 removed from the
rail. Gold now means the menu's active tab. A study on a design canvas
(2026-12-19) drew the chips on the card's fill with the control edge and
compared three selected looks: ink, gold and today's tint. The owner chose
the ink.

## Decision

- **A chip is a card-coloured control.** It rests on `card`, rimmed by the
  control edge (`border-control`), and fills with `button-outline-pressed`
  under a pointer or a finger. Every `outline` toggle now takes the
  control edge, so this narrows design/0003's "never an edge" for chips.
- **The selected chip is ink.** It fills with `foreground` under a
  `background` label: near-black under the light page's off-white in the
  light theme, near-white under near-black in the dark one. Gold stays the
  menu's (design/0013).
- **Attention keeps its amber.** A chip for what waits on someone (a sale
  missing its document or its money) rests on `warning-10` under a
  `warning` label until selected, rimmed by the same control edge.
- **Prodeje groups its chips.** A vertical rule parts everything, what
  waits on someone, and the rest.
- Vertical lists and joined segments of `outline` toggles keep the soft
  accent for their selected item; they are choices, not filters.

## Alternatives considered

- The gold pill of the menu for the selected chip. It ties the chips to
  the menu, but two gold marks on one screen compete, and gold on white is
  only about 1.6 : 1.
- Today's soft tint, now edged. The quietest, but the faint mark this
  replaces.
- A new `chip` variant opted into per screen. Every horizontal row of
  separate outline toggles is already a filter or a short chooser, so the
  kit's existing case carries the look without a variant web lacks.
- Counts on the Prodeje chips, as in the mockups. navigation/0023 keeps
  them out (a query per write); a count needs its own measured decision.

## Consequences

A chip in a dialog sits on the card's own fill and is set off by its edge
alone. Choosers drawn as a chip row (the split bill's destination, the
staff tip's rounded totals, the debug console's level) take the same look.
A chip with its own content colours it from the selection itself, as the
tables' area chips do. The committed doc and store screenshots predate the
look until they are regenerated.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a filter bar's chips sit on the card's fill and the selected one takes the ink, not the gold (design/0014)`
- `apps/native-app/src/components/ui/ui-kit.test.ts > quiet text buttons, outline icon buttons, badges and outline toggles take the control edge; secondary icon buttons, primary, ghost, destructive and link draw none`
