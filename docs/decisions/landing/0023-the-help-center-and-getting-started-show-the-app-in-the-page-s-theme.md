# 0023 The help center and getting started show the app in the page's theme

Status: accepted
Date: 2026-12-22

## Context

The documentation screens were captured in the dark theme only, so a guide
read on the light page showed an app that did not look like the reader's.
Finito follows the device's theme by default, and so does the landing.

## Decision

Every screen a guide or getting started (landing/0021) shows is captured in
both themes, and the page shows its own: light on the light page, dark on the dark one,
following the theme chosen in the header at once. Only the shown one is
downloaded.

Getting started's payment demo draws its keypad over the screens in the
colors of the same theme. The home page and the card terminal's
documentation (landing/0015) keep the dark screens.

## Alternatives considered

A `<picture>` with a `prefers-color-scheme` source: rejected, it follows the
device and ignores the theme chosen in the landing's header.

## Consequences

`bun run docs:screenshots:native` writes the light mockups into
`apps/native-app/docs/mockup-light/<language>/`, beside the dark ones in
`docs/mockup`; the phone frame's status bar is drawn in dark ink over them.
A new screen is captured in both.

## Enforced by

- `apps/landing/src/features/help/help-guides.test.ts > help guides > show only screens the native app's documentation captures`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > shows a guide's and getting started's screens in the page's theme`
