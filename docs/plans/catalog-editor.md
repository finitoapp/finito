# Catalog editor: set up the whole catalog in one place in Finito

## Status

Plan, 2026-12-04. Phases 1–4 implemented on `feat/catalog-editor` in
`.claude/worktrees/catalog-editor`, from `origin/main`, uncommitted; tried on
the web build only, not on an Android device. Records written: onboarding/0017,
catalog/0010, catalog/0011, catalog/0012 (supersedes catalog/0007),
navigation/0014.

Prototypes (private canvas, page "v2 – po UX review" is current):
<https://claude.ai/artifact/XYRk6mnjhWnN3YkJcRuz9g>

## Context

Setting up an empty catalog in Finito costs one trip to a form per item:
Settings → Items → "+" → a ten-field form (name with library suggestions,
internal name, price and currency, discount, description, internal
description, SKU, category combobox, VAT, scan code) → Save → back to the
list. That is six to eight actions per item, so a café's forty items take
over 250. Other gaps:

- **Categories have no screen of their own** (navigation/0003, catalog/0004).
  A category is made when an item is saved, and renamed from the combobox.
  Neither categories nor items can be reordered, though both have
  `sortOrder`.
- **The starter pack is offered only on onboarding's last step**
  (onboarding/0013). An account that chose "Start empty", came from Payky or
  started on the keypad never sees it again.
- **Related products** (catalog/0007) open the whole form again, one chip at a
  time.

The offers editor (offer/0012, `apps/native-app/src/features/offers/`)
already solves the same problem for a menu: sections in one card, a line
typed at the end of each section (name ⏎ price ⏎), suggestions under the
name, lines edited in place on a wide window, and the catalog in a panel
beside it. This plan maps it onto the catalog:

| Offers editor | Catalog editor |
| --- | --- |
| section | category |
| line | item |
| catalog panel | product library panel |

Core already writes in bulk: `planCatalogCategoriesByName` with
`upsertNewCatalogCategories`, and `planCatalogItemsAtEnd` with
`upsertNewCatalogItems`. Onboarding's `planStarterItems` composes them.

## Decided with the user (2026-12-04)

- **Settings → Items becomes the editor** (`/settings/items`). It replaces
  the list and is not a second screen beside it. Finito only; Payky's web
  catalog is unchanged.
- **An item is saved per row**, the moment its row is complete, as offer
  lines are. There is no draft and no "Save all".
- **The quick row has three fields: name, price and VAT.** The category is
  the section. Every other field stays in the item's detail.
- **Sources in the first version:**
  - the starter pack, offered after onboarding too;
  - the product library panel beside the editor on a wide window;
  - library suggestions under the quick row's name.
- **Starter pack rule: a typed price adds the product.** There are no
  checkboxes, and the same rule applies on onboarding's last step. This
  supersedes onboarding/0013's "every product checked, each checked one
  needs a price".
- **Rows queued from the library are kept on the device.** Leaving the
  editor while any of them waits for a price asks first.
- **UX review outcome (v2 prototypes):**
  - quiet table cells on a wide window;
  - no per-item ↑/↓ in the first version;
  - a category's actions in a ⋯ menu;
  - a ⋯ menu in the header;
  - no "add here" target mode;
  - the phone's quick row on two lines;
  - copy addresses the merchant formally ("vy"), as the rest of the app does.

## Decided after the review of the built editor (2026-12-04)

- **An item opens in a dialog over the editor on a wide window**, as a
  reservation over the day (navigation/0011): the item's form and the full
  create form are transparent modals framed by `DetailFrame`, so the editor
  stays drawn under the scrim with its queue; phones keep the screens
  (navigation/0014, edited).
- **Where a library product goes:** the section whose quick row has the
  cursor only while something is typed in that row; otherwise the library
  category's match, else a new category. The panel's hint names the
  section while a typed-in row decides it (catalog/0011, edited).
- **No automatic linking:** a name typed exactly as a library product but
  not picked stays unlinked.

Where the specification below differs from these or from the records, the
records hold.

## UX specification

### Layout

- **Phone:**
  - **Header:** Back, "Položky" and a ⋯ menu.
  - **Body:** the search field, then one card holding the sections.
  - **Section header:** the category's name, a pencil, the item count and ⋯.
    "Bez kategorie" comes last and has no actions.
  - **Rows:** each row shows the picture, the name, "DPH 12 %" under it, the
    price and a chevron. A tap opens today's item detail
    (`/settings/items/[catalogItemId]`).
  - **At the end:** each section ends with its quick row, and the card ends
    with "Nová kategorie".
- **Wide window:**
  - **Width:** the editor takes the whole window beside the rail, with no
    settings column. This is a new navigation record; see below.
  - **Rows:** each row is a table row with columns picture | name | price |
    VAT | ›.
  - **Quiet cells:** cells are plain text until hovered or focused, then they
    become fields: `InlineEditField` for the name and price, `Select` for the
    VAT. Only the quick row and the queued rows look like fields at rest.
  - **Column header:** sticky.
  - **Library panel:** stands beside the table from the same width as the
    offers catalog panel (`CATALOG_PANEL_MIN_WIDTH` 900 px of the screen,
    360–380 px wide).
- **Search:**
  - filters rows by name, internal name and scan code, as today's list does;
  - while it is non-empty, the quick rows and "Nová kategorie" are hidden.
- **Scanner:** a hardware scan behaves as on today's list. A known code opens
  the item; an unknown one opens the full form carrying the code.

### Quick row (one per section)

- **Fields:** name, price (in the account's currency) and VAT.
  - On the phone the name takes a line of its own, with the price and VAT
    under it.
  - On a wide window the three sit in the table's columns.
- **Library suggestions:** while the name is typed, up to three library
  suggestions appear under it (`LibraryNameField`, `useLibraryItemFields`).
  - A product already in the catalog (by `libraryProductId`) is listed as
    "v katalogu" and cannot be picked.
  - Picking a product fills the name, picture and VAT, never the price
    (catalog/0007), and moves the cursor to the price.
- **Keyboard:**
  - Enter on the name goes to the price unless a suggestion is highlighted.
  - Enter on the price or the VAT saves once the row is valid.
  - Tab goes name → price → VAT. Esc clears the row.
  - A plain Enter never picks a suggestion (offer/0012's reason holds).
- **Saving:**
  - A valid row saves through `createCatalogItemAtEnd` with the section's
    category, then clears and puts the cursor back in the name.
  - The saved item is highlighted with a "Přidáno" badge for a moment where
    it landed.
  - Writes go through a write queue, as in offers, so rows typed fast keep
    their order.
- **VAT:** the account's default rate, or the library's. A rate chosen by hand
  stays for the section's next row (`useLibraryItemFields` already keeps a
  hand-picked rate over a pick).
- **Duplicates:** a name the section already has (case and diacritics aside)
  shows a warning under the row. It is not refused: two cafés may sell two
  "Latte".
- **Errors:** pricing errors show under the row (catalog/0001: a zero price
  needs a VAT rate). Discounts are not typed here: the price is unsigned and
  a discount is created from the ⋯ menu (catalog/0002 sets the sign only on
  create).

### Library panel (wide window)

- **Contents, top to bottom:**
  - the starter packs (Kavárna, Bistro, Bar);
  - the library search;
  - the library's products grouped by library category, each with "Přidat
    celou kategorii".
- **Product states:** "v katalogu" (✓), "čeká na cenu", or addable. On hover
  an addable product says where it would go ("+ do Káva").
- **A click queues the product**, without saving, into one of:
  - the section whose quick row has focus, or
  - otherwise the category the library names (the merchant's category
    spelling it, else a new one, catalog/0007's matching).

  A new category is created when its first queued row is saved, not on the
  click, so an abandoned queue leaves no empty category.
- **Queued rows:**
  - A queued row sits in its section above the quick row, marked "čeká na
    cenu", with a price field, the VAT field and × to drop it.
  - Enter on a queued price saves it and jumps to the next queued row still
    missing a price.
  - The panel shows "N produktů čeká na cenu · Zahodit".
- **Bulk add:** "Přidat celou kategorii" and the packs open the price dialog
  (below) for those products.

### Leaving with queued rows

While any queued row exists, removing the editor screen asks first.
- **What triggers it:** Back, Android's back button, the rail or tab bar.
  Opening an item's detail does not, since the editor stays mounted
  underneath.
- **The dialog:** "Zahodit N rozpracované položky?", naming them: "Lungo,
  Domácí limonáda a Tonic ještě nemají cenu, takže se neuložily." The buttons
  are "Zůstat" (default) and "Zahodit a odejít" (destructive).
- **Mechanism:** `usePreventRemove` from react-navigation, with the dialog
  through `confirm-host.tsx`.
- **On the PWA**, a reload or closed tab gets only the browser's own
  `beforeunload` prompt.
- **Queue lifetime:** the queue lives in the editor's state only. A killed
  app loses it, which is accepted.

### Starter pack: a typed price adds the product

The same rule applies in the editor's dialog (a sheet on the phone, a
centered card on a wide window, navigation/0012) and on onboarding's last
step:

- **Content:** the pack's products, grouped by library category, each with a
  price field. There are no checkboxes.
- **What gets added:** only products with a readable price, 0 included
  (catalog/0001). An empty price skips the product.
- **Blocking:** an unreadable price ("abc", "4.555") is marked and blocks the button,
  because something typed must not vanish.
- **The button** is always available otherwise and counts as it goes
  ("Přidat 6 položek"). Enter jumps to the next empty price.
- **Already in the catalog:** products the catalog already has (by
  `libraryProductId`) are shown dimmed as "v katalogu", without a field.
- **Prefill:** names, categories and VAT come from the library as in
  onboarding/0013. Categories are matched or created, and everything is
  written in one batch.
- **Onboarding** keeps "Začít bez položek" and the rule that a pack the
  library stops offering blocks Finish. Typing no price now simply finishes
  with an empty catalog.

### Menus

- **Header ⋯:**
  - "Přidat slevu": the full form with the discount switch on.
  - "Položka se všemi poli": the full form (`/settings/items/new`). EAN, SKU,
    descriptions and internal name stay there.
  - "Startovní balíček".
- **Category ⋯:**
  - "Přejmenovat" focuses the inline name; the pencil does the same.
  - "Posunout výš" and "Posunout níž".
  - "Smazat kategorii", which confirms and adds "Položky zůstanou bez
    kategorie" (catalog/0004).
- **Empty catalog:** two cards. "Začít hotovým menu" offers the three packs.
  "Vlastní kategorie" holds the field for the first category; Enter makes it
  and puts the cursor in its quick row.

## Architecture

### Core (`packages/core`)

- **`moveCatalogCategory({ id, direction })`** in
  `catalog-category-actions.ts`: swaps `sortOrder` with the neighbour in one
  batch, like `moveOfferSection`.
- **Starter items move to the catalog module.** `planStarterItems` moves from
  `app-settings-actions.ts` to `catalog-item-actions.ts` as an exported plan
  half, with `upsertNewCatalogCategories` and `upsertNewCatalogItems` as the
  write half.
  - A new Task, `createStarterItems(items)`, writes a pack's categories and
    items in one batch for the editor.
  - `finishOnboarding` imports the plan half and keeps its single batch with
    the settings row.
  - `OnboardingStarterItem` moves with it (`catalog-item-types.ts`, renamed
    `StarterItem`). The rule that an actions file writes only its own tables
    is why this lives in the catalog module.
- No schema change.

### App-shared (`packages/app-shared`)

- **`onboarding-starter-pack.ts` becomes `starter-pack.ts`.**
  - State: `{ packId, prices }`. `uncheckedProductIds`,
    `isStarterProductChecked` and `setStarterProductChecked` go.
  - `starterItems` takes the currency and country as parameters (onboarding
    passes CZK/CZ, onboarding/0001; the editor the account's) and the
    catalog's `libraryProductId`s to leave out.
  - It returns the priced products. `hasUnreadableStarterPrice` and
    `starterPackAddCount` serve the button.
  - `canFinishOnboarding` drops the "every checked product priced" rule.
- **Tests:** the starter pack tests move and change with it.

### Native app (`apps/native-app/src`)

- **`features/catalog/items/`:**
  - `catalog-editor-page.tsx` replaces `items-page.tsx` behind the same route.
    It measures its width as `OfferEditor` does: table and panel from the
    same thresholds, `SectionList` for the sections, search, scanner,
    preloaded queries.
  - `category-section.tsx`: header with the inline name, pencil, count and ⋯
    menu (`DropdownMenu`); rows; quick row.
  - `catalog-item-row.tsx`: the phone row (`VerticalNavRow` style) and the
    wide quiet table row.
  - `new-item-row.tsx`: the quick row, modelled on offers' `NewLineInput`.
  - `library-panel.tsx`, `pending-items.ts`, plus its test: the queue as a
    pure reducer (add, dedupe by product, drop, next missing price, where a
    product goes) and its rows.
  - `starter-pack-dialog.tsx`.
  - `use-leave-guard.ts`.
  - `related-products-card.tsx` and `new-item-return.ts` stay for the full
    form's return path (catalog/0007) until phase 4 decides otherwise.
- **`features/shared/`**, moved because two features use them
  (`feature-boundaries.test.ts`):
  - `starter-pack-prices.tsx`, the price list out of
    `onboarding/starter-pack-section.tsx`;
  - `use-write-queue.ts` and `catalog-sections.ts` (`catalogSections`,
    `suggestCatalogItems`), out of `features/offers/`.
- **Kit:** `components/inline-edit-field.tsx` gains a quiet look, borderless
  until hovered or focused. The kit is ours, so this is allowed;
  `ui-kit.test.ts` keeps its edge rules.
- **Wide window:** `core/master-pane.ts` gets a way for one detail to take the
  whole window beside the rail, for example `fullWindowDetails =
  ["/settings/items"]`; `app/_layout.tsx` then draws no master pane for it.
- **`ui-parity/ui-parity-map.ts`:** the items-page entry maps the editor's
  files to web's `items-page.tsx`, with the reason in `allowedDifferences`
  (Payky keeps its list).
- **i18n:** a `catalog.editor.*` namespace in the settings group files
  (`en`, `cs`, `sk`, `vi`). The starter pack copy is reworded in
  `onboarding.ts` for the new rule. All copy uses the formal "vy".

### Unchanged

- **Routes:** `/settings/items/new` and `/settings/items/[catalogItemId]`,
  and the `catalog` permission on all three routes.
- **Category actions:** `createCatalogItemAtEnd`, `renameCatalogCategory` and
  `deleteCatalogCategory`.

## Decision records

Numbers are the next free ones today.

- **catalog/0010: Finito sets up the catalog in an editor.** Covers:
  - categories as sections, items as rows, the quick row of name, price and
    VAT saved per row;
  - a category made from "Nová kategorie" exists at once (catalog/0004's
    "made when the item is saved" stays for the forms);
  - duplicates are warned, not refused;
  - the header and category menus.
- **catalog/0011: Library products wait in the editor for a price.** Covers:
  - the panel and where a product goes;
  - the queue kept on the device, and the category created with its first
    saved row;
  - asking before leaving with a queue.

  It restates catalog/0007's "never the price".
- **onboarding/0017: A starter pack product is added when it has a price.**
  - Supersedes onboarding/0013 and restates what still holds: the packs, the
    library's names, categories and VAT, the single batch, and a pack the
    library stops offering blocking Finish.
  - Offers the pack from the catalog editor too.
- **navigation/0014: Finito: the catalog editor takes the whole window beside
  the rail on a wide window.**
- **Phase 4 only, if kept:** catalog/0012, a saved library item offers its
  related products as chips under the quick row that queue rows. It
  supersedes catalog/0007's "each chip opens the create form".

Each record names its tests under `## Enforced by` (`bun run check:decisions`).

## Phases

1. **Core and the pack rule** (shippable on its own):
   - `moveCatalogCategory`;
   - starter items move to the catalog module, with `createStarterItems`;
   - `starter-pack.ts` with "a typed price adds";
   - onboarding switched to it, `starter-pack-prices.tsx` shared, and
     onboarding/0017.

   Tests: the core actions, the `starter-pack.ts` units, the onboarding
   finish tests in `app-settings-actions.test.ts`.
2. **The editor:**
   - sections and rows (phone and quiet wide table);
   - the quick row with library suggestions, duplicates and the "Přidáno"
     highlight;
   - "Nová kategorie", rename, move and delete;
   - the header ⋯ menu, search, scanner, empty state, and the whole window on
     a wide screen.

   Records: catalog/0010 and navigation/0014. The Maestro flows in
   `apps/native-app/e2e/flows/catalog/` (`items-crud`, `items-search`,
   `items-category-filter`, `categories-*`) are rewritten against the
   editor. A new flow types a category and three items with the keyboard
   only.
3. **Library panel and queue:**
   - the panel, the queue reducer and its rows, and the leave guard;
   - the pack dialog in the editor and the empty state's packs;
   - "Přidat celou kategorii".

   Record: catalog/0011. Tests: the reducer units, and a web Maestro flow
   that queues two products, prices them and checks the guard.
4. **Related products in the editor (optional):** catalog/0012, or drop it
   and keep catalog/0007 for the full form only.

Each phase ends with `bun run check` and the native e2e flows it touches
(`bun run test:e2e:native:web`).

## Risks and checks

- **`usePreventRemove` and the tabs navigator.**
  - The rail and tab bar reach a tab with `router.navigate` or `dismissTo`
    (navigation/0006). Whether that removes `/settings/items` from the root
    stack, so the guard fires, is checked first, early in phase 3.
  - If it does not, the guard hooks the menu's navigation too.
- **Inline fields in a virtualized list.** A row that scrolls out unmounts
  and may drop an unsaved edit on the web, where scrolling does not blur.
  Mitigations: a generous `windowSize`, and the quick row as the section
  footer.
- **Large catalogs.** The editor reads all items (`catalogItemsQuery` already
  does today, for the scanner) and virtualizes their rendering. The table
  needs to be measured with a few thousand items before phase 2 ships.
- **Parallel appends.** Fast typing on two devices can give two items the same
  `sortOrder`. This already happens today, and the write queue only orders
  one device.

## Out of scope

- reordering items, and pasting a list from the clipboard;
- EAN in the quick row;
- Payky's web catalog;
- the bill's create-item dialog and the full form, which stay as they are.
