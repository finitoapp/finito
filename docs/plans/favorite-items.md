# Favorite items on Finito's bill

What the owner decided on 2026-12-28, over mockups of `/bill`:

- A chip "Favorites" (a star and the label) stands first among the bill's
  filters. With at least one favorite a bill opens on it, otherwise on "All".
- Favorites are picked by hand and keep an order of their own, one for every
  device of the account. Nothing sorts them by sales.
- Only who may edit the catalog (`catalog` permission) edits them.
- With no favorite, who may edit the catalog still sees the chip; it opens an
  empty page with "Choose favorites". Everyone else sees no chip.
- Opening a bill must not get slower.

Finito only. Payky keeps its bill, and its item form gets no switch.

## 1. Core (`packages/core/src/modules/catalog-item`)

- `catalogItem.favoriteSortOrder: NonNegativeIntegerSchema.nullable()`, `null`
  for no favorite, beside `keypadSortOrder` and independent of it. No index:
  the bill reads favorites out of `catalogItemsQuery`, which it already holds.
  Listed wherever a query or `catalogItemInsertValues` names the columns.
- `favorite-item-utils.ts`: `favoriteItems(items)` keeps the items with a
  place and sorts them by `favoriteSortOrder`, then `sortOrder`, then `id`, so
  two devices that gave two items one place show the same order. Generic over
  the columns it reads. The caller passes only items of the bill's currency.
- `favorite-item-actions.ts`, Tasks over `EvoluDep & EvoluOwnerDep`, error
  `never`:
    - `setItemFavorite({ id, favorite }): Task<void, …>`. On: after the last
      favorite of any currency; an item that already is one keeps its place.
      Off: `null`.
    - `orderFavoriteItems(ids): Task<void, …>`: `0..n-1` in one batch, writing
      only the rows whose place changes; an empty or unchanged order writes
      nothing. Items not in `ids` are left alone (another currency's, or one
      another device has just added).
- Deleting an item needs nothing: deleted rows are not read.

## 2. Native bill (`apps/native-app/src/features/bill`)

Pure rules in `bill-filter.ts` (tested), so `bill-page.tsx` only draws:

- `BillItemFilter = CategoryFilter | "inBill" | "favorites"`.
- `initialBillFilter(favoriteCount)`: `"favorites"` or `"all"`, read once as
  the cart mounts. A first favorite added later does not switch an open bill.
- `shownBillFilter({ filter, searching, favoriteCount, canEdit })`: what the
  grid and the chip show. `"favorites"` becomes `"all"` while a search is
  typed (a search covers the whole catalog), and when there is no favorite and
  the viewer cannot edit them.
- `offersFavorites({ favoriteCount, canEdit, itemCount })`: the chip shows with
  a favorite, or for who can edit once the catalog holds an item.

The grid:

- While favorites show, the grid's rows come from memory (`favoriteItems` over
  `currencyItems`) and `useEvoluQuery` is handed `catalogItemsQuery`, which is
  already loaded, instead of `billGridQuery`; so opening on favorites waits for
  no query it did not wait for before. `usePreloadBill` keeps warming the
  "All" grid in the background, so the first tap on "All" finds it,
  until a write drops it; then the favorites stay while it loads.
- Under the favorites, for who can edit: a ghost button "Edit selection and
  order", which opens the editor. With no favorite: `EmptyState` with a star
  and "Choose favorites", which opens the picker over the bill.
- A long press on a brick opens the item's sheet, for who can edit only. The
  brick's press target becomes React Native's `Pressable`: on the web Tamagui
  calls `onLongPress` on every click (`TableTile`). A tap must still render
  only the bricks whose quantity it changed.
- Editing and the sheet's switch go through
  `require("catalog", "access.action.editFavorites")` before they act.

`CategoryFilterBar` takes `leadingOptions` before "All", and a chip may carry
an icon; the kit's `ToggleGroupItem` takes `icon`, in the label's color.

New files, all in the bill's folder:

- `favorites-editor.tsx`: `FavoritesEditor({ items, columns, aspectRatio,
  pictureUrlOf, onAdd, onDone })`. Replaces the header, chips, grid and, on a
  phone, the summary while it is open; on a wide window the summary panel
  stays. "Favorites" with Done at its end, one line of help, then the bricks,
  each with its position number and a grip at the top left and a remove button at the top
  right, then a dashed "Add" brick. Android's back closes it.
- `use-grid-drag.ts` and `grid-drag.ts`: the drag. Hold a brick (or take its
  grip) and drag; the brick lifts and follows the finger, a dashed gold slot
  shows where it lands, the others move over and renumber. `grid-drag.ts` holds
  the pure geometry (slot under a point, order after a move), tested. TalkBack
  actions move a brick one place, as `DragHandle`'s do. The order is written
  on drop, shown at once and not flashing back while the write lands.
- `favorite-picker-dialog.tsx`: `FavoritePickerDialog({ open, onOpenChange,
  items, categories, pictureUrlOf })`: search, items by category, a star per
  row that adds or removes at once, "n selected", Done. Virtualized: a catalog
  can hold thousands of items.
- `favorite-item-dialog.tsx`: `FavoriteItemDialog({ item, categoryName,
  pictureUrl, onClose, onEditItem })`, the long press's sheet: add to or remove
  from favorites, and "Edit item".

## 3. Item form

`edit-item-page.tsx`: a "Favorite" switch after the business activity, saved at
once like the other switches. The create form has none: a new item is marked
from the bill or its form, once it exists.

## 4. Copy, decisions, tests

- Keys `bill.favorites.*`, `access.action.editFavorites` and
  `catalog.items.form.favorite.*` in en, cs, sk, vi.
- `docs/decisions/catalog/0023` (favorites are picked by hand, ordered, one
  order for the account) and `docs/decisions/navigation/0025` (Finito's bill
  opens on favorites; who sees the chip); the glossary gets "favorite".
- Core tests for the actions and the order; unit tests for `bill-filter.ts` and
  `grid-drag.ts`; a Maestro flow `e2e/flows/bill/favorites.yaml`.

## Not now

Favorites per device, favorites in Payky, a filter in the catalog editor, demo
favorites, dragging that scrolls a long list by itself.
