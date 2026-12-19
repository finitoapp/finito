# 0013 Finito: an offer opens over the whole width beside a narrow list of offers on a wide window

Status: accepted
Date: 2026-12-01

## Context

From 961 px a detail opens beside its root (navigation/0002), the two
sharing the window at 0.88 : 1.12, and on the web both sit in web's column
doubled, 2 × 576 + 24 = 1176 px, centred. An offer, `/offers/:offerId`
(navigation/0008), opens that way beside the list of offers. Its editor is
where a merchant builds a menu from the catalog, and it is to show the
catalog beside the menu's sections and lines: on a large monitor it got
about 640 px of a window several times wider, while the list beside it, a
few names and dates, took nearly as much. The reservations' day took the
whole window for the same reason (navigation/0011), but there the detail is
a short task in a dialog; an offer is a long edit that wants the room
itself.

## Decision

Finito alone, the offers alone.

- **A narrow list, a wide offer.** From 961 px, with an offer open, the
  list of offers keeps a fixed 300 px (`masterPaneWidths`,
  `src/core/master-pane.ts`, read by `app/_layout.tsx`) and the offer takes
  the rest of the window, on the web past web's
  column (`WebColumn`'s `fullWidth`), on an Android tablet as on the web.
  Between them is one screen padding (12 px), the space the offer leaves
  to its catalog panel: the list's padding overlaps the offer's, with no
  paneGap.
- **`/offers` alone** keeps its centred column, as before.
- Every other root keeps the halved column (navigation/0002) or its dialog
  (navigation/0011); a root joins this one by an entry in
  `masterPaneWidths`.

## Alternatives considered

- **A dialog over the list** (navigation/0011): a dialog suits a short task
  with a clear end; an offer is edited at length, with the catalog open
  beside it, and a dialog's margins would take the room it needs.
- **Widening web's two-pane column for every root**: the settings and the
  histories read best in a column; only the offer needs the width.

## Consequences

- An offer's screen gets the window's width less the rail (72 since
  design/0016, 80 before) and the list (300), plus the 12 px the paddings
  overlap: about 600 px at 961, 660 at 1024, 1080 at 1440.
  It chooses its own layout by that width (`useWideWindow`, or its measured
  width), not by the route.
- The list of offers is drawn 300 px wide beside an offer, so its rows must
  read at that width.

## Enforced by

- `apps/native-app/src/core/master-pane.test.ts > a detail over the whole width beside a narrow root (navigation/0013) > keeps the list of offers 300 px wide beside an offer, every other root in the halved column`

No test renders the panes: `app/_layout.tsx` reads the width through
`masterPaneWidthOf` and spreads `WebColumn` over the window with it, which
review keeps so.
