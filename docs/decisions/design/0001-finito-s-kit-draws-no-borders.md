# 0001 Finito's kit draws no borders

Status: superseded by design/0002
Date: 2026-12-01

Recorded after the fact: the rule held from 2026-11-03, when Finito's
native kit took fazole.fit's look (`3aa1c128`), until design/0002. It lived
only in `AGENTS.md` (Native UI kit) and in the kit's doc comments.

## Context

Finito (`apps/native-app`) draws the web app's screens from its own kit in
fazole.fit's look (Linky's `packages/ui`), where web's shadcn kit draws a
border round nearly every card, field and outline control. fazole.fit has
none: its surfaces are filled and rounded, and they separate by fill alone.

## Decision

Neither the native kit nor the landing draws a border. A box is a fill: a
card the `card` fill on the page, a field the `input-bg` fill in its card,
a secondary button the raised surface (`surface-raised`), an outline button
or chip the neutral fill (`neutral-soft`). Where web draws a border, the
native kit draws a fill instead. The radio's ring is the radio glyph, not a
box border, and Separator keeps its rule.

## Alternatives considered

Porting web's borders with web's `--border` color: rejected, it is web's
look rather than fazole.fit's, and too loud on the dark page.

## Consequences

Every separation rests on the step between two fills. On the light page
those steps are small (a white card on the grey page about 1.14:1, a field
in a card about 1.13:1), and nothing checked that a new screen kept to the
rule.

## Enforced by

Untestable as it stood: no test held it, only the guide and doc comments.
