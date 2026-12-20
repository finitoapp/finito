# 0041 The keypad sells by tiles, built-in or catalog items

Status: accepted
Date: 2026-12-18

## Context

payment/0040 gave a VAT payer's keypad a key per general item: a name a
rate keeps in `taxRate.generalItemNames`, sold as a line without a catalog
item. A general item could not say which business activity it belongs to
(catalog/0017), so every keypad sale went to the default one, and the
merchant kept a second list of names beside the catalog. A VAT payer without
documents and a non-payer got no keys at all.

## Decision

What payment/0040 decided about a sale of several lines still holds: a line
per key, the same key tapped again adds to its line, the lines add up to the
goods without the tip, and `createPayment` writes one `item` and one
`paymentLine` without a bill per line, in the payment's own batch, except
that Charge no longer asks for the tile of an amount typed without one
(narrowed by payment/0042). What the keys are changes:

- **Every account has keypad tiles**, VAT payer or not, issuing documents or
  not (`keypadTiles`).
- **No custom tile means the built-in set.** Built-ins are not stored. A VAT
  payer's are the defaults of payment/0038 (Jídlo and Nealkoholické nápoje
  at 12 %, Alkoholické nápoje at 21 %), each while its rate is active,
  whatever names the rates keep, and they sell as payment/0040's lines, the
  default business activity's; a payer without documents now gets them too.
  A non-payer's one built-in is "Zboží a služby", never shown on the keypad:
  its sale keeps no line and no item, as before. A sale that names a
  built-in tile on a non-payer's account keeps no line at all.
- **A custom tile is a catalog item** whose `catalogItem.keypadSortOrder` is
  set, its place on the keypad; `null` keeps it off. Any live custom tile
  hides every built-in.
- **An item can be a tile only when** it asks for its price (catalog/0019,
  catalog/0020), does not ask for its quantity, is no discount, sells by the
  piece (`unit` is `null`, catalog/0018), is priced in the account's
  currency, and has a rate where the account asks for rates (catalog/0016):
  `isKeypadTileEligible`. A marked item that stops being eligible is not
  offered, its catalog row shows no "On the keypad" badge, and nothing is
  written; with no eligible custom tile left, the built-ins return.
- **One custom tile sells without a key row** (`soleCustomKeypadTile`): the
  typed amount stays typed until the payment is created, which makes it
  that tile's line, so backing out of the tip screen or a failed payment
  leaves the amount to charge again. No tile is the plain keypad. Any other
  set shows the key row of payment/0040, **a single built-in tile
  included**: a payer whose only active rate has one default would
  otherwise sell everything silently under it.
- **A custom tile sells as its catalog item at the typed price**:
  `createCatalogItemSnapshot` with the amount as its price, quantity 1, a
  `catalogItem` payment line, so the line freezes the item's rate and
  business activity. `createPayment` reloads the item and refuses the sale
  (`KeypadTileStale`) when it is gone, no longer eligible, or in another
  currency, and writes nothing.
- **Editing.** Settings › Home screen › Keypad tiles (greyed out while
  home offers no Amount mode) is one list of what the
  keypad sells by, edited as tiles, never as catalog items. While the
  keypad sells the built-in set, its tiles are rows like any other, a
  non-payer's one "Zboží a služby" included. The first edit of any kind, a
  tile renamed, given another rate or business activity, added, deleted or
  moved, copies the set into catalog items in that edit's own batch, on the
  keypad in the order shown, with no price, Custom price on, its rate, the
  account's currency and the default business activity, and the Czech
  names their documents list, and then applies itself (`addKeypadTile`,
  `updateKeypadTile`, `deleteKeypadTile`, `orderKeypadTiles`); a built-in
  tile's name stays Czech unless it is renamed. A copy's id is made from its
  rate and name (`keypadTileCatalogItemId`), so two devices copying the set
  write one row each; an id whose row is live only goes back on the keypad.
  With its row deleted, a live item off the keypad that can be a tile, with
  the same name and rate, an earlier copy, goes back on it instead, and
  only without one is a copy made under a random id, so copying again does
  not pile up copies. A tile's sheet holds its name, its VAT rate (a
  payer's, required where the account asks for rates) and its business
  activity (while the account switches them on). A new tile is a catalog
  item with no price and Custom price on, in the account's currency, after
  the last tile, so a tile made here always can be one. Deleting a tile
  deletes its catalog item after a confirmation, which says the built-in
  set comes back when it is the last custom tile; the only built-in tile
  offers no delete, since it would come straight back. Restore default
  tiles, in the screen's menu once the tiles are custom, takes every tile
  off the keypad (`resetKeypadTiles`); the items stay in the catalog. A
  long press on a key of home's key row opens its tile's sheet, behind the
  tiles screen's permission; home has no other way into the tiles' settings.
  The item form has no keypad switch and no catalog item is picked as a
  tile; a tile's form says it is one and, once its sale no longer fits a
  tile, that it leaves the keypad. It stays marked, so undoing the change
  puts it back in its place.
- **A copy is a current write**, as any edit. Its id is made from the
  rate and the name, so two devices copying the set write one row per tile,
  and the later write wins its columns under last-write-wins.
- **No migration.** The general item names of payment/0040 never shipped
  in a release, so no account has names to carry over; an account that
  named them on a development build gets the built-in set.
- Payky keeps payment/0038 and payment/0040 over `generalItemNames`.

## Alternatives considered

- **Catalog items picked as tiles, a keypad switch on the item form, and
  the built-in set read only until copied.** Two places to edit tiles, a
  copy step and the rules an item had to meet made the settings hard to
  follow; a tile made and edited in its own sheet always is one.
- **A table of tiles of its own.** A tile would repeat the item's name,
  rate and activity, and two lists of what is sold would drift.
- **General items with a business activity.** A second catalog, with none
  of the item's rules.
- **Undeleting a deleted copy when the set is copied again.** The catalog's
  reads take a row as live only while `isDeleted` is empty, and Evolu can
  write it back only as `0`, so the row would stay hidden. A deleted copy's
  place is taken by a copy under a random id, as a business activity's name
  used before is (catalog/0017).

## Consequences

- A device that copies the built-in set again after another device deleted
  a copy, before it synced the delete, gives the deleted copy its place on
  the keypad; once the delete syncs that tile is gone again, and the next
  copy gets a random id.
- A device behind on sync whose merchant edits the built-in tiles writes
  its copies whole, so a name or keypad place another device gave the same
  copy meanwhile is lost to whichever write is later.
- A merchant who copies the built-in set in another language than Czech
  gets the Czech names, as their documents print them.
- In the statistics a keypad sale stays a sale without a bill, counted in
  the "Without item" row (`keypadSalesQuery`), whatever tile it sold; only
  its document's lines, and so the accountant's export, carry the item and
  its business activity.

## Enforced by

- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > isKeypadTileEligible > $case: $eligible`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypadTiles > a VAT payer without custom tiles sells the defaults of its active rates, whatever names they keep`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypadTiles > a non-payer without custom tiles sells no tile`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypadTiles > eligible custom tiles hide every built-in, in the keypad's order`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypadTiles > a non-payer's custom tiles are sold too`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypadTiles > with no eligible custom tile left the built-ins return`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > soleCustomKeypadTile > only a single custom tile sells without a key row, never a single built-in one`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypad tile identity > a built-in tile is its rate and name, a catalog tile its item`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > keypad tile identity > a copied tile's id is the same on every device`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > adds after the last tile, reorders in one batch, renames, deletes and resets`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > the first edit copies a VAT payer's built-in tiles into unpriced items with their rates, then applies itself`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > deleting a built-in tile keeps the others as custom tiles`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > a non-payer's first edit copies its one tile without a rate`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > copying again puts a live copy back and copies a deleted one anew`
- `packages/core/src/modules/catalog-item/keypad-tile-actions.test.ts > keypad tiles (payment/0041) > copying again reuses the copy of a deleted tile instead of making another`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad tiles (payment/0041) > sells a catalog item's tile at the amount typed, freezing its rate and business activity`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad tiles (payment/0041) > refuses a tile whose item is gone, in another currency or can no longer be a tile, and writes no payment`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad tiles (payment/0041) > sells a non-payer's custom tile as its item`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad tiles (payment/0041) > keeps a built-in tile's item for a VAT payer that issues no documents`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a non-payer's keypad sale of a built-in tile`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps one item and line per keypad line`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > throws on keypad lines that do not add up to the goods`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no general item on a payment of a bill`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > adds to the line of the same tile, else appends one`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > totals each rate, lowest first, and skips an unknown rate or none`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > a payment sells its lines, or without them the goods as the one custom tile's line`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what the document lists > a keypad sale of three lines gets a document line each and a recap per rate`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > refunds one line of a keypad sale on its corrective document`
