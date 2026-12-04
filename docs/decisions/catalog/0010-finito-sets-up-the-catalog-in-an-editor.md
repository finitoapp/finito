# 0010 Finito sets up the catalog in an editor, an item typed and saved per row

Status: accepted
Date: 2026-12-04

## Context

Setting up a catalog in Finito cost a trip to a ten-field form per item:
Settings › Items › "+" › the form › Save › back to the list, six to eight
actions an item, over 250 for a café's forty. Categories had no place of
their own (navigation/0003, catalog/0004): one was made when an item was
saved, renamed or deleted from the item form's combobox, and could not be
moved, though categories carry a `sortOrder`. The offers editor
(offer/0012) already sets up a menu the fast way: sections in one card, a
line typed at the end of each, suggestions under its name, lines edited in
place on a wide window. The plan is `docs/plans/catalog-editor.md`.

## Decision

Finito alone; Payky keeps its list of items, its form and its categories
screen.

- **Settings › Items is the catalog editor.** `/settings/items` shows one
  card of sections, one per category in its order, empty ones included,
  then "Uncategorized" for the items without a category (or of a deleted
  one) while it has any or while there are no categories
  (`catalogEditorSections`). A section's heading is its name, the pencil
  and the item count together, its menu at the far end; "Uncategorized"
  reads muted. Each section lists its items in their order, discounts
  included, and ends with its create row; the card ends with "New
  category". An empty catalog, no item and no category, says so ("No items
  yet") above the starter packs (catalog/0011), then, after "or", a card
  "Your own categories" with that field instead.
- **A row per item.** On a phone, or a window too narrow for a table, a row
  shows the item's picture (catalog/0009), its name over its VAT rate, its
  price, and opens the item's form. On a wide window the rows are a table
  under a column header that stays as they scroll: picture, then quiet
  cells for the name, price and VAT rate, plain text until hovered or
  focused, each saved on its own as the edit form saves it (a price keeps
  its sign, catalog/0002, and its refusals read as the form's,
  catalog/0001), and an expand button (`maximize-2`) opening the item's
  whole form over the table, muted until the pointer, a press or the
  keyboard's focus reaches it. At rest the price reads as a phone row
  writes it ("55,50 Kč", `formatMoney`) and the VAT rate as the
  bare rate ("12 %", the column's header naming it), its chevron showing
  under the pointer or the keyboard's focus; focused, the price is the
  number to edit. A discount's VAT cell reads "—": it has none.
- **An item is typed in its section's create row and saved by itself.**
  The row is a name, a price in the account's currency and a VAT rate, the
  account's default until one is picked; the category is the section's.
  There is no draft and no "Save all": the item is written when its row is
  submitted (`createCatalogItemAtEnd`), its row empties at once and the
  cursor goes back to its name, and the item is marked "Added" for two
  seconds where it landed, a table row tinted light gold with the mark
  right of its name, its height unchanged. Appends run one after another (the editor's
  write queue), so items typed fast keep their order.
  - Enter on the name goes to the price; Enter on the price or the VAT
    rate saves; Tab goes name, price, VAT; Escape empties the row.
  - The row is judged as the full form judges it (`newItemSubmit` over
    `parseCatalogItemForm`): a price that does not read, a sign (a
    discount is made only in the full form, its switch on, catalog/0002,
    so a minus is answered with the way there, the header's menu),
    or a zero price without a VAT rate from a VAT payer (catalog/0001) is
    named under the row, which keeps what was typed.
  - While the name is typed, up to three library products are suggested
    under it (catalog/0005); one the catalog already has (by
    `libraryProductId`) is listed as in the catalog and cannot be picked;
    on a phone they come under the price and VAT rate, so the price stays
    above the keyboard.
    A pick fills the name, the library link and its VAT rate, never the
    price (catalog/0012), and goes on to the price. A plain Enter never
    picks one (offer/0012's reason); on the web the arrow keys reach one
    and Enter then picks it.
  - A VAT rate picked by hand stays for the section's next item; one a pick
    filled goes back to the default (`clearedPrefillFields`).
  - A name the section already has, case, diacritics and spaces aside, is
    warned about under the row and still saved (`sameNameItem`): two cafés
    may sell two "Latte".
- **A category typed in "New category" exists at once.** Enter (the
  keyboard's submit) makes it at the end, or finds the one spelt that way,
  case and spaces aside (`findOrCreateCatalogCategory`), and puts the
  cursor in its create row. The field stands alone on its line, led by a
  list-plus icon: a button beside it halved it on a phone. catalog/0004's "a typed name becomes a category when the
  item is saved" still holds for the item forms' combobox.
- **A category is kept tidy from its heading.** Its name is edited where it
  reads as the heading, the pencil puts the cursor there, and a name
  another category spells is refused (`CatalogCategoryNameTaken`,
  catalog/0004). Its ⋯ menu has Rename, Move up and Move down among the
  categories (`moveCatalogCategory`, unavailable at either end) and
  Delete, which asks first, saying its items stay without a category, and
  soft-deletes it (catalog/0004). Items are not reordered here.
- **The header's ⋯ opens the full form:** "Add a discount" with its
  Discount switch on (`?discount=1`), and "Item with all fields", for the
  internal name, descriptions, SKU, scan code or another currency,
  each saying so in a second line; the starter packs follow apart
  (catalog/0011). Both
  return to the editor, which offers a library item's related products
  (catalog/0012).
- **Search and scans stay as the list had them.** The search filters the
  rows by name, internal name, SKU and scan code, case and diacritics
  aside, in memory, and hides the create rows and "New category" while it
  holds text. A hardware scan opens the item of a known code, searches for
  a code several items share, and opens the full form carrying an unknown
  one. It only acts: the code it typed into a focused field, the search or
  a create row, is taken back out (`withoutScan`), and the Enter closing it
  saves no row.

## Alternatives considered

- **A second screen beside the list** (an "Editor" entry): two places to
  manage the same items, and the list's form-per-item path would stay the
  one most merchants find first.
- **A draft and "Save all"**: a closed app or a crash would lose a whole
  section typed, and an error found at the end names a row long scrolled
  away. A row saved as it is typed is never lost.
- **The category in the create row**: the section already says it, and a
  fourth field slows every row for the rare item filed elsewhere, which
  the full form or the item's own form still moves.
- **Refusing a duplicate name**: a café may sell the same name twice
  (a small and a large one priced apart), so it is the merchant's call.
- **A signed price in the create row**: Android's decimal keyboard has no
  minus, and a discount typed by accident among forty items is costly; the
  full form's switch makes it on purpose.
- **Making a category only once an item is saved in it** (catalog/0004's
  rule): a section must exist before anything is typed into it.

## Consequences

- An item typed in the editor has no internal name, description, SKU or
  scan code until its form adds them, and is in the account's currency.
- A category made in "New category" and left empty stays, shown as an
  empty section, until it is deleted from its menu.
- Each create row reads the account's VAT rates and legal entity itself;
  the editor preloads them with the catalog.
- On a large catalog the rows are virtualized (`SectionList`), so a create
  row or a cell scrolled far away remounts and drops what was typed in it
  but not submitted.
- The item forms keep their fields and rules, laid out in sections
  (navigation/0014); the bill's create-item dialog and Payky are
  unchanged.
- catalog/0011 adds the product library beside the editor, the library
  products queued in its sections for a price, and the starter packs in
  the header's menu and on an empty catalog.

## Enforced by

- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > the catalog editor's sections (catalog/0010) > lists every category in its order, an empty one included, and the uncategorized last`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > the catalog editor's sections (catalog/0010) > leaves the uncategorized out while it is empty and there are categories to type into`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > the catalog editor's sections (catalog/0010) > searches the name, internal name, SKU and scan code, case and diacritics aside, showing only sections that match`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's duplicate warning (catalog/0010) > finds the section's item of the name typed, case, diacritics and spaces aside`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's submit (catalog/0010) > saves a named, priced row with its VAT rate`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's submit (catalog/0010) > sends the cursor to the name while nothing is named`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's submit (catalog/0010) > refuses a price that does not read, or a sign, which only the full form's discount sets`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's submit (catalog/0010) > refuses a zero price without a VAT rate from a VAT payer`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a hardware scan in the editor (catalog/0010) > takes the code it typed back out of a field`
- `packages/app-shared/src/library-product-prefill.test.ts > the next item of a create row (catalog/0010) > keeps a VAT rate chosen by hand for the next item`
- `packages/app-shared/src/library-product-prefill.test.ts > the next item of a create row (catalog/0010) > drops a VAT rate a library pick filled, back to the row's own`
- `packages/core/src/modules/catalog-category/catalog-category-actions.test.ts > a category is made on the item (navigation/0003) > creates the category the first time and reuses it by name afterwards`
- `packages/core/src/modules/catalog-category/catalog-category-actions.test.ts > moveCatalogCategory > swaps a category with its neighbour in one batch`
- `packages/core/src/modules/catalog-category/catalog-category-actions.test.ts > moveCatalogCategory > does nothing at either end`
- `packages/core/src/modules/catalog-category/catalog-category-actions.test.ts > moveCatalogCategory > moves past a deleted category to the next live one`
- `packages/core/src/modules/catalog-category/catalog-category-actions.test.ts > a category is renamed from the item (catalog/0004) > refuses a name another category spells, writing nothing`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item actions > appends catalog items with an increasing sortOrder`

The keyboard flow, the "Added" mark, the quiet cells and the menus are
driven end to end by the Maestro flows in `apps/native-app/e2e/flows/catalog/`
(`editor-keyboard.yaml` types a category and three items with the keyboard
alone), which `check:decisions` cannot list.
