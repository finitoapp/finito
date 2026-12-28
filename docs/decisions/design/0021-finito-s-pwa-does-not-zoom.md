# 0021 Finito's PWA does not zoom

Status: accepted
Date: 2026-12-28

## Context

The installed PWA zoomed like a web page: a pinch, easily made by accident
at a counter, left the terminal magnified with its buttons out of sight.
iOS also zooms by itself onto a focused field whose text is under 16 px,
and the kit's fields are 15 (design/0007). The Android app does neither,
and Linky's web export turns both off. The owner asked on 2026-12-28 for
the zoom to go.

## Decision

- Finito's page sets `maximum-scale=1, user-scalable=no`, so neither a
  pinch nor focusing a field zooms it.
- The floor plan's own zoom (navigation/0018) stays: it is the app's.

## Alternatives considered

- **Fields at 16 px**: stops only iOS's zoom on focus, not the pinch, and
  undoes design/0007's type scale in every form.

## Consequences

Someone who needs larger text can no longer pinch the page and relies on
the system's or the browser's own settings; the smallest text is 11 px
(design/0007). Payky's web app is unchanged.

## Enforced by

- `apps/native-app/src/platform/env-insets.test.ts > the PWA's page never zooms`
