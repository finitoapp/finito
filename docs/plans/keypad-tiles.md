# Keypad tiles from the catalog

Finito's keypad "general items" (payment/0040, stored as comma-joined names in
`taxRate.generalItemNames`) become **keypad tiles**: either a fixed built-in
set, or catalog items the merchant picked. A tile that is a catalog item
carries that item's business activity (catalog/0017), VAT rate and category
into the sale. Mockups: https://claude.ai/artifact/8nzeFw2BkmWv1VtTCzDMjc
(boards S1–S7 settings, K1–K4 keypad).

## Rules (decided)

1. **Every account has tiles**, VAT payer or not, issuing documents or not.
2. **No custom tiles → the built-in set.** Built-ins are not stored; they
   follow the account's active VAT rates and the app's language, exactly as
   `offeredGeneralItems` with `generalItemNames === null` does today.
   - **Not a VAT payer** (`isVatPayer` false): one built-in tile,
     "Zboží a služby" (`keypadSaleLineName`), never shown. Its sale is what a
     keypad sale of a non-payer is today: the payment carries **no lines and
     no item** (no change for non-payers).
   - **VAT payer** (with or without documents): today's three defaults
     (Jídlo 12 %, Nealkoholické nápoje 12 %, Alkoholické nápoje 21 %), each
     only where its rate is active. They sell as today's keypad lines
     (`createStandaloneItemSnapshot`, default business activity). New: a payer
     without documents gets them too (today it got one plain amount).
3. **Custom tiles are catalog items** with a new nullable column
   `catalogItem.keypadSortOrder` (`NonNegativeInteger`): `null` = not on the
   keypad, otherwise the tile's position. **Any live custom tile hides every
   built-in.**
4. **An item can be a tile only when** (`isKeypadTileEligible`, core utils):
   - it asks for its price (`asksForPrice`: no price, or Custom price on);
   - it does not ask for its quantity (`!asksForQuantity`);
   - it is not a discount (`!isDiscountPrice(unitAmount)`);
   - it sells by the piece (no unit, or the piece unit; check catalog/0018 for
     the code), since the keypad sells one piece at the typed total;
   - it is priced in the account's currency (`createPayment` refuses another);
   - where the account asks for VAT rates (`asksForVatRates`, catalog/0016), it
     has a rate.
   A marked item that stops being eligible (an edit on another device, a merge)
   is simply not offered; nothing is written. If that leaves no eligible custom
   tile, the built-ins return.
5. **One custom tile → no key row.** The typed amount becomes that tile's
   line without a question; it stays typed until the payment is created
   (`useCreateTerminalPayment` builds the line from the goods), so backing
   out of the tip screen or a failed payment does not lose it. Zero tiles
   (non-payer built-in) → today's plain keypad. Otherwise, **a single
   built-in tile included** (a payer whose only active rate is 21 %), the
   key row and the lines pill/sheet of payment/0040; Charge with an amount
   not yet given a tile asks which tile ("Druh zboží" question).
6. **A custom tile sells as its catalog item at the typed price**: the snapshot
   is `createCatalogItemSnapshot({ ...item, unitAmount: typed })`, quantity 1,
   one `item` + one `paymentLine` per line, no bill, in the payment's own batch
   (as payment/0040's lines). The same tile tapped again adds to its line.
7. **Editing** (reworked 2026-12-18: one list, tiles edited as tiles):
   Settings › Hlavní obrazovka gets a row "Dlaždice numpadu" under the modes
   (value "Výchozí" or the custom count), greyed out with a footnote while
   the Částka mode is off; the "Druhy zboží" row under Daňové sazby goes.
   The screen stays at `/settings/general-items`.
   - **One list.** Built-in tiles are ordinary rows (a non-payer's one
     "Zboží a služby", no rate); no badge, no copy button, no read-only
     state. The **first edit of any kind** (rename, rate, activity, add,
     delete, reorder) copies the built-in set into catalog items in that
     edit's own batch and then applies itself: core `addKeypadTile`,
     `updateKeypadTile(ref, changes)`, `deleteKeypadTile(ref)`,
     `orderKeypadTiles(refs)`, a `KeypadTileRef` being a built-in tile's
     place or a catalog item. Copies: deterministic ids
     `createIdFromString("keypad-tile:" + taxRateId-or-"none" + ":" + name)`;
     a live row only gets `keypadSortOrder` (a current write); a deleted one
     is not undeleted: a live, off-keypad, eligible item with the same name
     and rate (an earlier copy) is put back instead, else a copy gets a
     random id. A missing one is inserted with `unitAmount: null`,
     `customPrice: sqliteTrue`, the rate, the account currency, default
     activity, appended `sortOrder`, as a current write (last-write-wins).
     A built-in tile keeps its Czech name unless renamed.
   - **Tile sheet** (`features/shared/keypad-tile-sheet.tsx`, also opened
     by a long press on a home key): Název; Sazba DPH (payer only; required
     where the account asks for rates); Činnost (while business activities
     are on); Smazat dlaždici for an existing tile (confirm; the last custom
     tile's confirm says the defaults come back; no delete on the only
     built-in tile). A new tile is a catalog item with no price, Custom
     price on, the rate, the activity, the account currency, appended to the
     catalog and the keypad, so it always is eligible: no eligibility hints.
     Deleting soft-deletes the catalog item.
   - Rows reorder by drag; **Přidat dlaždici** opens the sheet; **Obnovit
     výchozí dlaždice** (confirm) sits in the header's ⋯ menu while the set
     is custom and clears `keypadSortOrder` on every tile; items stay.
   - Item form: no keypad switch and no picking catalog items as tiles. An
     item on the keypad shows "Položka je dlaždicí numpadu." on its edit
     form, or, once its sale no longer fits a tile, "Položka zmizí z
     numpadu."; `keypadSortOrder` is not cleared, so undoing the change
     puts it back.
   - Catalog list row: a small "Na numpadu" badge while the item is offered
     (on the keypad and eligible).
   - Home: no way into the settings from the key row (no pencil); a long
     press on a key asks for the screen's permission
     (`useRequirePermission`, `settings`) and opens the tile's sheet.
8. **No migration**: payment/0040's `generalItemNames` never shipped in a
   release, so nothing carries over.
9. **Payky (web) is out of scope** and keeps payment/0038/0040 behaviour over
   `generalItemNames` (its tax-rates page, its prompt). Keep it compiling.

## Core (`packages/core`)

- `catalog-item.ts`: `keypadSortOrder: NonNegativeIntegerSchema.nullable()`;
  load it in the catalog item queries that the UI and `createPayment` read.
- Keypad tiles module code (put it where the domain fits, e.g.
  `catalog-item/keypad-tile-*.ts` or next to `tax-document-line-utils.ts`):
  - `KeypadTile` = `{ kind: "builtIn", key?, name, taxRateId }` |
    `{ kind: "catalogItem", catalogItemId, name, taxRateId }`.
  - `keypadTiles({ vatPayer, asksForVatRates, taxRates, catalogItems })`:
    `{ source: "custom" | "builtIn", tiles }`, the pure rule above (non-payer
    built-in → `tiles: []` for selling).
  - Queries for the tiles (`keypadTileItemsQuery`, ordered by
    `keypadSortOrder`, not deleted).
  - Actions: `addKeypadTile`, `updateKeypadTile`, `deleteKeypadTile`,
    `orderKeypadTiles` (each copying the built-in set first in its own
    batch while the keypad sells it), `resetKeypadTiles()`. Actions write
    only `catalogItem` (catalog-item module owns it).
- `KeypadLine` = `{ kind: "builtIn", name, taxRateId, amount }` |
  `{ kind: "catalogItem", catalogItemId, amount }`.
  `createPayment`: lines distinct by tile (`builtIn` by `taxRateId+name`,
  `catalogItem` by id) and adding up to the goods, else throw as today.
  `loadItemsOfKeypadSale` no longer returns `[]` for accounts that do not ask
  for rates: built-in lines need a VAT payer, catalog lines load their items
  and fail with a domain error (`KeypadTileStale`, in the create-payment error
  union, translated in `createPaymentErrorKeys`) when an item is gone or no
  longer eligible.
- Decision record: a new `payment/0041` that supersedes payment/0040 (mark it
  `Status: superseded by payment/0041`), stating rules 1–8, with `## Enforced
  by` naming the tests. catalog/0017's note that keypad lines are always the
  default activity: add a pointer in its Consequences (README allows that).
- Tests beside the code: `keypadTiles` rule table, eligibility, createPayment
  with catalog lines (activity + rate frozen, stale item refused, non-payer
  with custom tiles), the actions.

## Finito UI (`apps/native-app`)

- Home keypad (`terminal-home-page.tsx`, `general-item-keys.tsx`,
  `keypad-sale-lines*.ts(x)`, atoms, `use-create-terminal-payment.ts`):
  rule 5 instead of `useAsksForVatRates`; Charge reloads the tiles at press as
  `loadRatesAsked` does today.
- "Druh zboží" prompt (`tax-rate-prompt-host.tsx`, `app-shared/tax-rate-prompt`):
  offers the keypad tiles in Finito; Payky keeps `offeredGeneralItems`.
- Settings screen (`settings/keypad-tiles/keypad-tiles-settings-page.tsx`),
  the shared tile sheet (`shared/keypad-tile-sheet.tsx`, with the business
  activity field moved to `shared/`), row move (`home-screen-settings-page.tsx`,
  tax-rates page), the item edit form's note (`item-sale-fields.tsx`),
  badge (`catalog-item-row.tsx`), home's long press
  (`keypad-tile-keys.tsx`).
- i18n en/cs/sk/vi; `ui-parity-map.ts` reasons; Maestro flows under
  `apps/native-app/e2e/flows/vat-rate/` and `subflows/add-keypad-tile.yaml`.
