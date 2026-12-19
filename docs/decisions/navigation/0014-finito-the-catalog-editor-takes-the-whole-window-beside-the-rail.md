# 0014 Finito: the catalog editor takes the whole window beside the rail, its item forms a dialog over it

Status: accepted
Date: 2026-12-04

## Context

From 961 px a setting opens beside Settings, the two sharing the window at
0.88 : 1.12, and on the web both sit in web's column doubled, 2 × 576 +
24 = 1176 px, centred (navigation/0002, restated by navigation/0004).
Settings › Items is now the catalog editor (catalog/0010), a table of
every category and item edited in place, with a picture, name, price, VAT
and open-button column, and the product library is to stand beside it
(`docs/plans/catalog-editor.md`). Beside Settings it got about 640 px,
while the settings list, which the merchant does not need while setting up
the catalog, took nearly as much. The offer's editor met the same problem
and kept a narrow list beside it (navigation/0013); the settings list has
nothing to do with the catalog, so it need not stay at all. A UX review of
the first version found the item's form, opened from a row's button,
replacing the whole editor with the settings list and the form.

## Decision

Finito alone, the catalog editor alone.

- **The editor takes the whole window beside the rail.** From 961 px,
  `/settings/items` draws no root beside it (`fullWindowDetails`,
  `src/core/master-pane.ts`, read by `app/_layout.tsx`) and spreads over
  the window's width less the rail, on the web past web's column
  (`WebColumn`'s `fullWidth`), on an Android tablet as on the web. It
  chooses its layout by its measured width: a table from 520 px of its
  own column, rows as on a phone below.
- **Its own details open in a dialog over it**, as a reservation over the
  day (navigation/0011). From 961 px, an item's form
  (`/settings/items/:id`) and the full create form (`/settings/items/new`,
  from the header's menu, Add a discount or a scan of an unknown code) are
  a card 640 wide centred over the editor under a scrim, as tall as their
  screen up to the window's (`fullWindowDialogWidths`,
  `src/core/master-pane.ts`; drawn by `DetailFrame`). The stack presents
  them as transparent modals, so the editor stays mounted and drawn under
  the scrim: its queued rows, what was typed and its scroll are kept, and
  as nothing removes it, opening one never asks about the queue
  (catalog/0011). They stay routes of their own, screens on a phone: Back,
  the close button, a tap on the scrim or Escape return to what opened
  them, the editor (or to the editor when opened cold), and the full form
  still hands a saved library item back to it (`?added=`, catalog/0012).
  The rail stays usable beside the scrim. Opened from elsewhere (the
  bill's empty state), the full form is the same dialog over that screen.
- **The forms are laid out for the dialog.** Their sections sit on the
  dialog's surface, with no card around them, two fields side by side
  where both fit (the price and its currency beside the VAT rate, the scan
  code beside the SKU), and their actions stay pinned under the fields in
  the dialog's footer: Cancel and Add item on the create form, Delete item
  and Done on an item's, every field of which saves itself. On a phone
  each section is a card, and Add item or Delete item ends the screen. A table row
  opens its item with an expand button (`maximize-2`), as an inline-edited
  grid opens a whole record: the row itself is edited in place.
- **Every other setting** keeps the halved column; a detail joins this one
  by an entry in `fullWindowDetails`.

## Alternatives considered

- **A narrow settings list beside it** (navigation/0013's way): the list is
  about the rest of the settings, and 300 px of it would still take room
  the library panel needs.
- **A dialog over Settings** (navigation/0011): a dialog suits a short
  task; setting up a catalog is long, and its margins would take room.
- **The item forms over the whole window too**: a form of one column reads
  worse spread wide.
- **The item forms beside Settings** (this record's first version, as
  every setting's form, navigation/0002): the button of a row swapped the
  whole editor, its library and its queue for the settings list and the
  form, and back again, losing the merchant's place.
- **The editor drawn a second time behind the dialog** (as navigation/0011
  draws the day): that copy would hold none of the queue or what was
  typed, which live in the editor's own state, and would open at the top.

## Consequences

- On a wide window the rail is the way to the rest of Settings while the
  editor is open; Back returns to Settings.
- A window resized across 961 px with an item's form open draws it the
  other way, the form kept: every width frames it in the same views.
- The editor gets the window less the rail (72 px since design/0016, 80
  before): about 890 px at 961, 1370 at 1440, room for the library panel the plan puts beside it.

## Enforced by

- `apps/native-app/src/core/master-pane.test.ts > a detail over the whole window beside the rail (navigation/0014) > draws the catalog editor alone, its item forms and every other detail beside their root`
- `apps/native-app/src/core/master-pane.test.ts > a detail in a dialog over a full-window one (navigation/0014) > opens an item's form and the full create form in a dialog over the catalog editor, nothing else`

No test renders the panes: `app/_layout.tsx` reads the route through
`isFullWindowDetail` and `fullWindowDialogOf`, spreads `WebColumn` over the
window with them, presents the item forms as transparent modals and frames
them in `DetailFrame`, which review keeps so. The dialog's opening, closing,
the `?added=` hand-over and the forms' sections and footers were tried
on the web build only.
