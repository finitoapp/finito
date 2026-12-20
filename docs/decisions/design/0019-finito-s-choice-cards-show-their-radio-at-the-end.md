# 0019 Finito's choice cards show their radio at the end

Status: accepted
Date: 2026-12-20

## Context

A choice card (a `FieldLabel` around a `Field` holding a `RadioGroupItem`,
design/0005) is pressed as a whole and carries a title, often a description,
sometimes an icon. Most of Finito's put the radio first, at the left edge,
ahead of the text the owner reads to choose; the tips' customer/staff choice
already put it last. Finito's rows keep their controls at the right edge:
switches, chevrons, values. The owner asked on 2026-12-20 for the radio on
the right, starting from the receipts' premises choice.

## Decision

- **A choice card's radio is the last child of its `Field`**: in a row card
  it sits at the right edge after the text (and any amount), in a tile it
  sits under the title. Icons stay before the text.
- Plain radios outside a card (the document policy's matrix, a radio beside
  a word) keep their place: they are not choice cards.

## Alternatives considered

- **The radio first, as Material lists have it**: the dot then leads a card
  whose text is what decides, and Finito's other row controls are on the
  right.
- **The kit reordering the card's children itself**: a call site's order
  would then lie about what is drawn.

## Consequences

Web's choice cards (Payky) are unchanged; shadcn's own choice card example
also puts the radio last, so the native files stay close to it.

## Enforced by

- `apps/native-app/src/components/ui/ui-kit.test.ts > a choice card's radio is the last thing in its field`
