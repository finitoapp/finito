# 0003 Finito's kit rims blocks, fields and quiet controls, and draws its rules in the block edge's tone

Status: accepted
Date: 2026-12-04

This supersedes design/0002, which it restates so nothing of it is lost; the
one change is the rule a `Separator` draws.

## Context

Under design/0001 Finito's kit separated every surface by fill alone. The
fills are close in tone: on the light page a white card sits on the grey
page at about 1.14:1 and a field in a white card at about 1.13:1; on the
dark page a card is about 1.19:1 off the page. A dim phone, glare or a
washed-out panel loses steps that small, and light-mode fields inside a card
nearly vanish. The concept that preceded design/0002 compared three
variants on Finito's PWA in both themes, at rest and pressed.

design/0002 left `Separator` on web's `border-color`. A rule mostly sits
inside a block it splits (the catalog and offers editors' sections in one
card, a payment's detail, the tax recap, a menu's groups), and on the dark
page that tone is about 2.77:1 against a card while the card's own rim is
about 1.24:1: the line inside a card was louder than the card's edge.

## Decision

The kit sets blocks, fields and its quiet controls off by an edge: a 1 dp
rim, `edge(scope)` and `edgeWidth` in `apps/native-app/src/theme/tokens.ts`,
in one of two theme tones built as a veil of the ink
(`apps/native-app/src/theme/themes.ts`), so one tone composites over
whatever fill it rims:

| Token | Light | Dark | Rims |
| --- | --- | --- | --- |
| `border-subtle` | `lightVeil(0.12)` | `darkVeil(0.08)` | blocks on the page |
| `border-control` | `lightVeil(0.08)` | `darkVeil(0.06)` | fields and quiet controls |

- **Block edge** (`border-subtle`): `Card` (so table tiles and the bill's
  item bricks), `VerticalNavShell` (lists and `ListSkeleton`), the dialog's
  sheet (all but its foot) and centered card, the alert dialog, the toast,
  an `Alert` in every tone but `invert`, whose tint alone sits close to the
  fill around it;
  the phone's menu bar along its top and the wide window's rail along its
  right side only; and the feature-level blocks that draw a block fill
  without a `Card`.
- **Control edge** (`border-control`): `Input`, `Textarea`, the `InputOTP`
  slots (joined, so no seam doubles), the `Select` and `Combobox` triggers,
  `SearchInput`'s row; `Button` `secondary` and `outline` with a label;
  `Badge` `secondary` and `outline`; the `Tabs` list's track; `outline`
  `ToggleGroup` items in a vertical list or joined segments (which share
  their seam); the radio choice
  card (`RadioGroupItemCard`), checked or not; an unchecked `Checkbox`.
- **Rules take the block edge's tone** (`border-subtle`): `Separator` (and
  so `DropdownMenuSeparator`) and `FieldSeparator`'s line, so a rule inside a
  card reads no louder than the card's own rim.
- **Never an edge**: `Button` `default` (primary), `ghost` (the keypad's
  keys and every header icon, which an edge would turn into a grid of
  rings), `destructive` and `link`; an icon-only button of any variant,
  whose round fill already stands apart; a horizontal row of separate
  `outline` toggles, a filter bar's chips (the category filter, the tables
  filter), set off by their fill on the page (design/0014 narrows this: the
  chips take the control edge); `Badge` `default`,
  `destructive` and `ghost`; an `invert` `Alert`, a solid fill; the switch; a checked checkbox (the primary fill); the radio's
  own circle, whose 2 dp `muted-foreground` ring is the radio glyph; the
  tabs' triggers and sliding pill; the home-mode cards, which are not a `Card`; the landing.

An edge is static: it never sits in a transition or a `hover:`/`press:`
clause, and focus, `invalid` and a press change the fill, not the edge. The
edge's contrast against the fill it rims stays between 1.1:1 and 1.6:1 in
both themes (measured: light card 1.29, field 1.17; dark card 1.24, field
1.18), well under WCAG 1.4.11's 3:1 on purpose: it is decorative, as the
fills, labels and placeholders already identify each control.

## Alternatives considered

- Variant A, blocks and fields only, the concept's recommendation:
  buttons, chips and the tabs track would stay fills. Quieter on busy
  screens (payment, tables), but a secondary button or a chip in a white
  card would rest on the same 1.1:1 step a field no longer does, so the
  quiet controls take the field's edge too. The full variant B edged the
  filter chips and icon-only buttons as well; on the busy screens (the
  bill, tables) that read as outlines rather than fills, for little gain
  where the fill already parts them from the page, so they draw none.
- Variant C, an edge on the dark page only, in stronger tones: leaves the
  light page, where separation is weakest, as it was.
- Web's `--border` (the theme's `border-color`): fine on the light page
  (1.35:1 on a card) but 2.77:1 on a dark card, far too loud, and web's cool
  slate rather than the page's hue. For the same reason a `Separator` no
  longer keeps it (design/0002 did).
- Rules in the control edge's tone (`border-control`): a step fainter
  than the card's rim, so a rule splitting a card would sit below the edge
  that sets the card off; the block tone keeps the two equal.
- Changing only the catalog and offers editors' rules: every other rule
  inside a card had the same imbalance.
- `StyleSheet.hairlineWidth`: one physical pixel, about 0.36 dp on a 2.75×
  panel, so it varies with density and is close to invisible at these
  alphas; it would need about twice the alpha, and would not match the PWA.

## Consequences

A content-sized block or control grows by 2 dp; a fixed-height one (a 44
field, a 32 toggle) keeps its height and loses 2 dp inside. The tabs track
draws its edge as an overlay rather than a border, since the PWA and React
Native measure a bordered view's children from different corners and the
sliding pill is placed from such a measure; the menu bar takes
its top edge from its top padding, so `menuBarHeight` holds. The bill's
item brick on the bill turns its edge gold with its ring, so the two read
as one 3 dp ring. A feature that draws a block fill (`card`, `tile`) without
a `Card` spreads `edge("block")` itself. The committed doc and store
screenshots (`docs:screenshots:native`, `docs:screenshots:terminal`, the
Google Play assets) predate the edges until they are regenerated. Every
rule in Finito, separators in menus and the bill's and payment's details
included, turns quieter, most visibly on the dark page.

Narrowed by design/0017: an `outline` icon button takes the control edge.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a rule draws the block edge's tone`

- `apps/native-app/src/components/ui/ui-kit.test.ts > a border in components/ is the kit's edge or a listed deliberate one`
- `apps/native-app/src/components/ui/ui-kit.test.ts > quiet text buttons, outline icon buttons, badges and outline toggles take the control edge; secondary icon buttons, primary, ghost, destructive and link draw none`
- `apps/native-app/src/components/ui/ui-kit.test.ts > an alert takes the block edge, but for invert's solid fill`
- `apps/native-app/src/components/ui/ui-kit.test.ts > the switch and a checked checkbox draw no edge, an unchecked one does`
- `apps/native-app/src/theme/themes.test.ts > an edge stays mild on the fills it rims, in both themes`
