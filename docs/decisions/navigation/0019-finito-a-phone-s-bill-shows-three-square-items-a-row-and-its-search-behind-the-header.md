# 0019 Finito: a phone's bill shows three square items a row, its search behind the header

Status: accepted
Date: 2026-12-08

## Context

On a phone, Finito's bill (`/bill`) put the search field and the scan
button on a row of their own under the header, the category chips under
them, and two columns of item bricks 1.6 times as wide as they are tall
(design/0007) under those, above the bill's summary. Staff found too few
items on screen to sell from the grid without scrolling. The owner reviewed
mockups of four layouts on a 390×844 phone, with the demo café's items and
their pictures from the product library: today's layout showed four whole
items; the search and scan in the header with three columns of square
bricks (variant A) showed ten; a one-row summary bar, lower bricks and a
list showed more or read better at further cost. The owner chose variant A,
with square bricks rather than design/0007's 1.6, so a library picture
stays whole.

## Decision

On a phone, Finito's bill lays its items out three a row in square bricks
(`phoneItemGrid`). A brick's name and price sit at its bottom whether it
has a picture or not, so the names of a row line up, and an item on the
bill takes a gold pill in its top corner: a minus that takes one off and
its quantity, which opens the quantity dialog.

The header holds a magnifier and the scan button at its end. The search
field shows only once the magnifier is pressed: it then takes the header's
place over the whole width, focused, with no back button and its ✕ shown
at all times. The ✕, Android's back or Escape hides it again and clears
the search, and so does leaving the field while it is empty; a search
still typed in keeps it shown. The scan button
stays in the header and does not follow into the search row, where a press
on it would first leave the empty field and close the row under it.

A wide window keeps its layout: the search field and scan in its row, as many
bricks a row as fit, each 1.6 times as wide as tall (design/0007).

This narrows design/0007's bricks "1.6 times as wide as tall" to the wide
window.

## Alternatives considered

- **Three columns at design/0007's 1.6** fit about fifteen items, but the
  name and price cover most of a 117×73 picture.
- **A one-row summary bar** with Charge naming its amount, and the
  discard, split and table buttons moved into the opened summary, adds
  half a row more; not taken yet.
- **A list of rows with a thumbnail and a stepper** reads long names best
  but fits as many items as variant A.
- **Today's search row** stays on the wide window, which has the room.

## Consequences

- A phone shows about ten whole items above the summary instead of four.
- A brick on a phone is about 117 points wide, so a name of more than two
  lines is cut; a pictured item still asks the library for its 192-point
  picture (`TILE_PICTURE_SIZE`).
- The minus is 28 points, its touch target widened to 48 by the kit's
  `hitSlop`.
- Payky's web bill is unchanged.

## Enforced by

- `apps/native-app/src/features/bill/item-grid-rows.test.ts > a phone lays its items out three square bricks a row`

No unit test renders the header: the magnifier, the field taking the
header's place and its closing are `BillCart`'s state in
`apps/native-app/src/features/bill/bill-page.tsx`, which review keeps so.
