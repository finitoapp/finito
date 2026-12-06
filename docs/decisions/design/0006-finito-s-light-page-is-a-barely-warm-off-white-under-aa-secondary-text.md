# 0006 Finito's light page is a barely warm off-white under AA secondary text

Status: accepted
Date: 2026-12-06

This record changes two colors of the light theme only. design/0005 kept
every color as it was; the dark page still is.

## Context

The owner liked the light colors of the devices prototype and asked for them
after design/0005 brought over its shapes. Two of its colors differ from the
kit's: the page, a warm off-white (`#f6f5f1`, oklch 0.97 / 0.005 / 95)
where the kit drew a cool grey (`#eff0f1`, oklch 0.955 / 0.0015 / 255, the
dark theme's text color); and secondary text, `#5f666f` where the kit took
web's `#6e757e`, which reads 4.1:1 on the cool page, under WCAG AA (4.5).
The ink (`#1c232c`) and the white blocks were already the prototype's.

## Decision

- **Page.** The light page is oklch 0.96 / 0.005 / 95 (`#f3f2ee`,
  `lightPage` in `apps/native-app/src/theme/themes.ts`): the prototype's hue
  and chroma, a step darker, so a white card stays 1.1:1 off it rather than
  1.09. The splash and the PWA shell paint the same color. `muted` takes the
  page's hue at L 0.975.
- **Secondary text.** `muted-foreground` is `#5f666f` on the light page,
  5.3:1 on it and over AA on a card. `palette.ts` keeps web's value, which
  web still draws.
- **Temperature.** The light page leans to the gold's hue while the ink, its
  veils and the edges stay cool; they lie mostly inside white blocks, where
  the page cannot muddy them. The dark page keeps its cool hue (248): the
  two are never seen side by side.

## Alternatives considered

- The prototype's page as is (L 0.97): a white card drops to 1.09:1 off it
  and leans wholly on its edge, which a cheap terminal's screen in daylight
  may wash out.
- Warming the veils and edges too: the ink is the text color and stays one
  color; a warm veil under cool text reads brown.
- The darker secondary text in `palette.ts`: that palette is web's, guarded
  by `palette.test.ts`, and the dark theme reads it.

## Consequences

Every light screen's page shifts warm and its secondary text darkens. The
committed doc screenshots and mockups predate this until they are
regenerated. Not yet checked on the PAX terminal or a phone in direct light.

## Enforced by

- `apps/native-app/src/theme/themes.test.ts > light secondary text meets AA and a card stands off the page`
- `apps/native-app/src/theme/themes.test.ts > the splash paints each theme's background`
- `apps/native-app/src/theme/themes.test.ts > the PWA shell paints each theme's background`
