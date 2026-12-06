# 0005 Finito heads its blocks from outside and rules the rows of one block

Status: accepted
Date: 2026-12-05

design/0003 still holds and still sets every edge and every rule's tone;
this record adds to it. What it replaces lived only in the kit's doc
comments: the eyebrow title a list drew inside its card and the "no rules
between rows" of `VerticalNav`. The light page's switch and radio take the
ink.

## Context

The owner compared Finito's settings and detail screens with an HTML mockup
of the same screens and kept these of its details as the kit's look:
sections headed above their cards, sentence case, rather than an uppercase
eyebrow inside them; one card per group of rows, split by hairline rules,
where `SettingsTileList` laid tiles 2 apart and `VerticalNav` drew no rules;
an icon tile leading a row; a group's sub-heading inside a card; on the
light page a switch whose checked thumb is the ink (a white thumb washes out
on the gold) and a radio whose checked ring and dot are the ink; a selected
choice card ringed in gold; and a destructive action at the end of a detail
screen drawn as text. Every other color, the dark page above all, was to
stay as it was.

## Decision

- **Sections.** A block's heading sits above it: `Section`
  (`apps/native-app/src/components/section.tsx`), the title `sm` semibold
  muted, an optional control at its end, an optional `xs` muted footnote
  under the block, 4 in from the block's side and 8 from it. Screens stack
  sections in `Screen`'s gap (16, design/0007). `VerticalNav`'s `title` and
  `ListSkeleton`'s draw a `Section`. A title stays inside its card only
  where the card's header carries a description and actions of its own
  (`CardHeader` with `CardDescription` and `CardAction`), and in a dialog;
  a card that is only a group of rows or fields takes a `Section` instead.
- **Rows of one block.** Rows in one card are split by a 1 dp rule along a
  row's top in the block edge's tone (`rowRule` in
  `apps/native-app/src/theme/tokens.ts`, `border-subtle`, design/0003's tone
  for rules), with none above the first row or under a group label. A
  pressed or active row's fill still reaches the card's sides; the rule
  composites over it. `VerticalNav` and `ListSkeleton` draw them, and
  `SettingsTileList` is one card (the list's shell, block edge) whose
  children, `SettingsTile`s, `SwitchRow`s and `ListGroupLabel`s, are rows
  of it.
- **Group labels.** `ListGroupLabel` heads a group of rows inside a card,
  `xs` bold muted, 16 in, 12 over and 4 under it; a `VerticalNav` item's
  `group` draws one where the group changes.
- **Icon tiles.** `RowTile` puts a row's icon on a 40 tile, 12 round: the
  gold's `primary-20` tint under the `accent-text` icon, or the
  `neutral-soft` fill under the text color. No new colors. A tile is for
  a row that stands for a thing (a device, a donation), never for a
  navigation list such as Settings or About, whose icons stay bare.
- **Switch, light page.** The checked thumb is `foreground`, the unchecked
  track an ink veil (`lightVeil(0.18)`), the unchecked thumb white; the
  track stays 52 × 32. The dark page keeps web's.
- **Radio, light page.** Checked, a 2 dp `foreground` ring round an 8 dot
  in `foreground` on no fill (`radio-checked-fill`, `radio-checked-ring`,
  `radio-dot`). The dark page keeps web's filled `primary` circle round a
  `primary-foreground` dot.
- **Selected choice.** A checked `RadioGroupItemCard` and a selected
  `OptionToggleGroup` item are ringed by a 2 dp `primary` rim
  (`ChoiceSelectedRim`) laid over their control edge, so a selection moves
  nothing and no edge enters a transition. Their fills stay as they were.
- **Destructive end action.** A destructive action closing a detail screen
  is a text button, `Button variant="ghost" labelColor="destructive"`; the
  kit adds no variant, so its names stay web's.

## Alternatives considered

- Rules in the control edge's tone (`border-control`, the mockup's 8 %):
  design/0003 already chose the block tone for every rule inside a card.
- Inset rules starting at the label, as iOS draws them: the mockup runs
  them across the card, and a row without an icon would start them
  elsewhere.
- A title inside every card, kept as a `CardTitle`: it is what the owner
  asked to leave.
- A 13 px heading, the mockup's: no font token has it; `sm` (14) is one
  step up, `xs` (12) would match the group labels.
- A `destructive-ghost` button variant: web has none, and a ghost button
  recolored with `labelColor` already draws it.
- A 10 dot on a light radio, the mockup's: the dark radio's dot is 8, and
  one size for both keeps the dark page as it was.

## Consequences

Every `VerticalNav`, `ListSkeleton` and `SettingsTileList` changes at once:
titles move above their cards, rows gain rules, a settings list becomes one
card. A `SettingsTileList` still placed inside a `CardContent` draws a card
inside the card until its screen moves it into a `Section`. Feature screens
that draw a `VerticalNavTitle` inside a `VerticalNavShell` keep the old
eyebrow until they are migrated; `VerticalNavTitle` stays exported for them
only. A caller drawing `VerticalNavRow`s of its own gets rules only where it
passes `first={index === 0}`. The committed doc and store screenshots
predate this until they are regenerated.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a list's title is a section heading above its card`
- `apps/native-app/src/components/ui/ui-kit.test.ts > the rows of a block are split by the block edge's rule`
- `apps/native-app/src/components/ui/ui-kit.test.ts > a selected choice takes the gold rim`
- `apps/native-app/src/components/ui/ui-kit.test.ts > a border in components/ is the kit's edge or a listed deliberate one`
- `apps/native-app/src/theme/themes.test.ts > a light switch and radio draw the ink; the dark page keeps web's`
