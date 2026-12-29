# 0023 Favorites are picked by hand, in one order for the account

Status: accepted
Date: 2026-12-29

## Context

Staff sell a handful of items all day, and on Finito's bill each of them had
to be found among the whole catalog, by its category or by a search. The
owner decided on 2026-12-28, over mockups of the bill, that a merchant
chooses those items and the bill offers them first (navigation/0025).

## Decision

Finito only; Payky keeps its bill, and its item form gets no switch.

- **A favorite is a catalog item with a place**, `favoriteSortOrder`; `null`
  is no favorite. It says nothing else about the item, which sells as before
  and stays in its category.
- **People pick and order them**, whoever may edit the catalog (`catalog`).
  Nothing marks, sorts or drops a favorite by itself.
- **One order for every device of the account**: it syncs with the item.
- **A new favorite goes to the end**, after the last one of any currency. An
  item marked again keeps its place, and one taken off leaves the others
  where they are.
- **A new order writes only the items whose place changes.** A favorite it
  does not name, of another currency or just added on another device, keeps
  its place, and an item taken off meanwhile does not
  come back once its removal has synced.
- **Two items may hold one place** when two devices edit apart. The
  catalog's own order and then the id settle it, so every device shows the
  same order.
- **A favorite is no keypad tile** (payment/0041), nor the other way round:
  an item can be both, each with a place of its own.

## Alternatives considered

- **Sorting by sales.** The grid would move under the staff's fingers, who
  tap an item by where it stands.
- **An order per device.** Set up once is enough for the account, while each
  device would have to be set up again.
- **Reusing `keypadSortOrder`.** A keypad tile must ask for its price
  (payment/0041), and most favorites have a fixed one; marking a favorite
  would also change what the keypad sells.

## Consequences

- A bar and a kitchen of one account cannot have favorites of their own.
- A favorite that stops selling stays until somebody takes it off.
- Two devices that order the favorites at once end up with a mix of both
  orders, the later write of each item, the same on both.

## Enforced by

- `packages/core/src/modules/catalog-item/favorite-item-utils.test.ts > favorite items (catalog/0023) > are the items with a place, in their own order and not the catalog's`
- `packages/core/src/modules/catalog-item/favorite-item-utils.test.ts > favorite items (catalog/0023) > two items given one place show in the same order on every device`
- `packages/core/src/modules/catalog-item/favorite-item-actions.test.ts > favorite items (catalog/0023) > a new favorite goes after the last one of any currency, and one marked again keeps its place`
- `packages/core/src/modules/catalog-item/favorite-item-actions.test.ts > favorite items (catalog/0023) > an item taken off or deleted is no favorite, and the others stay in place`
- `packages/core/src/modules/catalog-item/favorite-item-actions.test.ts > favorite items (catalog/0023) > a new order writes only the places that change, and an unchanged one nothing`
- `packages/core/src/modules/catalog-item/favorite-item-actions.test.ts > favorite items (catalog/0023) > a new order leaves alone the favorites it does not name and never brings one back`
