# 0017 Finito's outline icon buttons are edged

Status: accepted
Date: 2026-12-19

## Context

design/0003 set the quiet text buttons off by the control edge and left
every icon-only button without one, its round fill standing apart. An
`outline` icon button's fill is the neutral one a page and a card already
come close to, so on Accounting's documents the arrows that move a month
back and forth read as two icons rather than buttons. The owner asked on
2026-12-19 for them to have a border.

## Decision

- **An `outline` icon button takes the control edge**, as an `outline`
  text button does: the month's arrows, the bill's discard, the refund's
  quantity steppers, the inline edit's discard. `outline` means an edge on
  web too.
- **A `secondary` icon button keeps no edge**: its raised fill stands apart
  (the table plan's tools, the chat's send).
- `default`, `ghost`, `destructive` and `link` buttons draw none, as
  design/0003 has it; the keypad's keys and the header's icons are ghost.

## Alternatives considered

- **An edge on the month's arrows alone**: a prop at one call site, and
  every other `outline` icon button would stay the same faint blot.
- **Every icon button edged**: the secondary ones already stand apart, and
  ghost ones would turn the keypad into a grid of rings.

## Consequences

This narrows design/0003's "an icon-only button draws none" for `outline`.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > quiet text buttons, outline icon buttons, badges and outline toggles take the control edge; secondary icon buttons, primary, ghost, destructive and link draw none`
