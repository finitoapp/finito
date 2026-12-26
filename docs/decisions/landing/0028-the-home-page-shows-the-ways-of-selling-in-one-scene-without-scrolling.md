# 0028 The home page shows the ways of selling in one scene, without scrolling

Status: accepted
Date: 2026-12-26

## Context

The three ways of selling (an amount, items, tables) were told by scrolling:
photo cards to pick from, then three or four steps, each most of a screen
high, past a phone that stayed. The cards scrolled away, so a small switcher
followed the story down, in the header's empty middle. The header's menu has
grown since, and the switcher covered it; on a phone it covered the steps'
titles. The owner asked on 2026-12-26 for another way to switch and picked one
of three mockups.

## Decision

- **The ways of selling, the steps of the one on show and the phone are in one
  scene** that fits a screen. Nothing sticks to the window or floats over the
  page.
- **A wide page lists the three ways**, the one on show opened to its steps,
  beside a photo of such a place with the phone in front. **A narrow one** has
  a switcher above the phone and the step's text under it; a swipe over the
  phone moves by a step.
- **The scene moves on by itself, a step every 6 seconds or as long as its
  screens play** (landing/0029), through all three ways and around. Once a
  visitor picks a way or a step, it stays with that way.
- **With a pointer or the keyboard on it, it also stays with the way on show**
  and plays it to the end again. A button pauses it, the phone included. With
  reduced motion it does not move on at all.
- **The scene keeps its height whatever it shows**, so the page below never
  moves while someone reads it.
- **Every step's text is in the prerendered page** (landing/0002), and a link
  to `#flow-amount`, `#flow-bill` or `#flow-tables` opens that way.
- A way's screenshots load when it opens, or one step before.

## Alternatives considered

The switcher on the phone that stays, the scrolling kept: rejected, the block
stays two and a half screens long, and on a phone the switcher still floats
over the text.

Photo cards that open in place: rejected, the text lies over a photo, and on a
phone the open card is taller than the screen.

## Consequences

The block is 955 px high on a wide page instead of 2450. A longer step text
has to fit the list beside the 600 px high stage at 1024 px, or the scene
changes height.

## Enforced by

- `apps/landing/src/features/landing/landing-sale-ways.test.ts > nextShown > goes through every way of selling, step by step, and starts over`
- `apps/landing/src/features/landing/landing-sale-ways.test.ts > nextShown > stays with the way of selling the visitor picked`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > has every step of the three ways of selling in its home page`
