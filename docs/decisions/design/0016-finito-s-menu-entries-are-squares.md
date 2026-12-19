# 0016 Finito's menu entries are squares

Status: accepted
Date: 2026-12-19

## Context

design/0013 drew the rail's entries as fully round 56 × 44 pills and the
bar's active pill as wide as its tab. On a wide window the rail's active
entry was then the one fully round fill among the app's 12-round buttons,
fields and tiles. The owner asked for the menu's icon backgrounds to be
rounded as everything else is, then for them to be squares, and on a wide
window for a larger icon on a narrower rail, and on a phone for a
slightly larger bar.

## Decision

- **A menu entry's fill is a 12-round square.** The active gold fill and
  the hover and press fill take `shape.control`, the corner of a button or
  a field.
- **On the bar** the square is 44, Linky's `TabBar` tab and a step above
  the kit's `control.md`, with a 22 icon, centred in its tab; the bar grows
  to 52 above the safe area. The whole tab still takes the press, and the
  sliding pill is the same square.
- **On the rail** the square is `control.lg` (48) with the bar's 22 icon,
  the logo tile grows to the same 48, and the rail narrows from 80 to 72
  (`menuSidebarWidth`).
- The business's picture at the top of the rail keeps its own 12-round
  tile.

## Alternatives considered

- Keeping the rail's pill. It is what the owner asked to change.
- A 16-round corner, a card's. It is a block's corner, and the entry is a
  control.
- A 44 square on a 64 rail. The owner found it too tight and asked for
  something in between.
- A 24, 26 or 28 icon in the rail's square. The owner found it too large.

## Consequences

The bar and the rail draw the active entry in the same shape at every
width. A wide window gives the screens 8 more points, which the widths
navigation/0013 and navigation/0014 work out now count with; a phone gives
them 4 fewer above the bar. The committed doc and store screenshots
predate the look until they are regenerated.

## Enforced by

- `apps/native-app/src/components/menu-nav.test.ts > the menu's entries are 12-round squares, larger on the narrower rail (design/0016)`
