# 0007 Finito's kit is a step denser than Fazole's

Status: accepted
Date: 2026-12-06

design/0002, 0003 and 0005 still hold. This record changes the sizes they
mention in passing: a field or toggle's height and `Screen`'s gap (24 in
design/0005) are this record's.

## Context

On a small display, a PAX A920Pro's 360 × 720 dp, the kit's fazole.fit
sizes left little on screen: four catalog items above the bill's summary,
three rows of tables, a settings screen cut off after its first rows. The
owner compared five variants at that size (today; the whole app scaled to
0.875; compact kit tokens; compact tokens with denser grids; and those with
a smaller type scale) and chose the last.

## Decision

- **Controls.** `control` in `apps/native-app/src/theme/tokens.ts` is `sm`
  28, `md` 40 and `lg` 48, down from fazole.fit's 32/44/56. A button, a
  field, a select, a menu item and a list row take their height from it;
  no feature writes 44 or 56 of its own. A button keeps its 48 touch target
  through `hitSlop`. The switch stays Material 3's 52 × 32.
- **Spacing.** `Screen` pads its content 12 and stacks its children 16
  apart (was 16 and 24); a `Card` pads 12 (was 16); a settings row is
  `control.lg` high, 12 in, 6 over and under.
- **Type.** The type scale is set a step smaller through `withSmallerType`
  (`apps/native-app/src/theme/type-scale.ts`): 12/14/16 are 11/13/15,
  their line heights 15/18/22, Tamagui's numbered sizes with them, so a
  `Text` with no size of its own is 15. Text takes its size from the scale,
  not a number of its own, so it shrinks with it.
- **List rows.** A row's title is `sm` semibold, as a settings row's is,
  its details `xs` and an amount at its end `sm`: the activity lists, an
  account's transactions and the notifications, whose titles were the
  default size in bold, a size above everything around them.
- **Grids.** A catalog item's brick in the bill is 1.6 times as wide as it
  is tall (was square) and a table's tile at least 96 high (was 144), so
  the bill shows six items and the tables screen six tables on that
  display. A tile still grows to fit its bills.

## Alternatives considered

- **Scaling the whole app** (Android's display density, `wm density 280`,
  or CSS `zoom` on the PWA) shrinks everything at once with no code, but
  also every touch target to 38.5, and leaves the square bricks as few as
  before: they only grow with the wider window.
- **Compact tokens alone** kept the grids as they were, the screen the
  owner found most cramped.
- **Compact sizes only on a short window** would keep two sets of sizes to
  maintain for a gain only phones over 760 dp tall would see.

## Consequences

Finito departs from Linky and Fazole's sizes, which design/0002 and 0003
otherwise follow; a component ported from Linky takes the kit's `control`
rather than Linky's numbers. Small text is 11 and 13: readable on the PAX,
but nothing goes under `xs`. Charts keep their own 10 axis labels.

## Enforced by

- `apps/native-app/src/theme/density.test.ts > density > the kit's controls are 28, 40 and 48 high`
- `apps/native-app/src/theme/density.test.ts > density > the type scale is a step under Tailwind's`
- `apps/native-app/src/theme/density.test.ts > density > the body and heading fonts take the smaller type scale`
- `apps/native-app/src/theme/density.test.ts > density > a control's height comes from the control tokens, not fazole's 44 or 56`
- `apps/native-app/src/theme/density.test.ts > density > text sizes come from the type scale, not a number of their own`
