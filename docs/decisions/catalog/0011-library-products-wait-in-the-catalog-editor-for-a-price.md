# 0011 Library products wait in the catalog editor for a price

Status: accepted
Date: 2026-12-04

## Context

The catalog editor (catalog/0010) types an item per row, and its create
row's name already suggests library products (catalog/0005). A café
setting up its catalog mostly wants products the library has, a dozen at a
time, but the library carries no prices (catalog/0012): an item added
without a price typed by the merchant would sell at one nobody chose. The
starter packs were offered only on onboarding's last step (onboarding/0017),
so an account that started empty, came from Payky or sells on the keypad
never saw them again. The plan is `docs/plans/catalog-editor.md`.

## Decision

Finito alone; Payky's catalog is unchanged.

- **The library stands beside the editor on a wide window.** From the
  width the offers' catalog panel shows at (offer/0012), a panel beside the
  table shows the library: its title and what a pick does, while rows wait
  for a price how many and Discard, the starter packs two to a row, a
  search (`searchLibraryProducts`), and the library's products under their
  library categories, each heading ending with "Add the whole category". A
  product reads as in the catalog (by `libraryProductId`, not to be picked
  again), waiting for a price, or addable; on the web an addable one says
  on hover where it would go. Without a loaded library there is no panel
  and no error (catalog/0005).
- **A picked product waits in a section for its price, never saved
  without one.** Picking queues it, once: a product already queued or in
  the catalog is not queued again. It goes to the section whose create row
  has the cursor **while something is typed in that row**, its name or its
  price (`typingSection`): a cursor merely resting in an empty row, where
  each save leaves it, decides nothing. Otherwise it goes to the merchant's
  category spelling the library category's name, case and surrounding
  spaces, then diacritics aside, an exact spelling preferred
  (catalog/0012's matching); else to a new category of that name, shown as
  a section of its own marked "New"; a product the library files under no
  category goes to the uncategorized (`pendingDestination`). A create row
  taken off the screen with the cursor in it (scrolled away, or redrawn as
  the window crosses the table's width) decides nothing more.
- **The panel says where a pick goes without hover**, as a touch screen
  has none: while a typed-in create row decides it, its hint names that
  section ("A product you pick now goes to Coffee, where you have started
  typing an item"); otherwise it says a pick goes to the product's own
  category. Each queued row then sits in the section it went to.
- **A new category is made with its first saved row.** Until then it
  exists only in the queue, so a queue abandoned leaves no empty category.
  Once a category of that name exists, by that save or the merchant's
  typing, the rest of its rows land in it (`settledPendingCategory`).
- **A queued row is priced in place.** It sits above its section's create
  row, a rounded row tinted a light gold inside the card (several in a row
  stay rows, not a block), marked "Waiting for a price", with a price field
  in the account's
  currency, the VAT rate the library gives for the account's country or
  the account's default (catalog/0012), and × to drop it. Its price is
  judged as the create row's (`newItemSubmit`, catalog/0001, catalog/0002).
  Enter on the price or the VAT rate saves it through the editor's write
  queue (`createCatalogItemAtEnd`, with its library product), marks it
  "Added" where it landed, and moves the cursor to the next queued row still
  missing a price (`nextMissingPrice`); Escape on the price drops it. A row
  the core refuses comes back with what was typed.
- **The price is never prefilled.** catalog/0012 stands: the library gives
  the name, picture, VAT rate and category, and only the merchant types a
  price.
- **The queue is kept on the device, in the editor alone, and leaving asks
  first.** Nothing of it is written or synced; a killed app loses it.
  While any row waits, removing the editor, by Back, Android's back
  button or a tab of the bar or rail, asks "Discard unfinished items?",
  naming them as the rows that have no valid price yet, a price that does
  not read included, with Stay and Discard and leave. Opening an item's
  form, which leaves the editor mounted under it (a dialog over it on a
  wide window, navigation/0014), asks nothing. On the web the browser asks
  before a reload or a closed tab.
- **The starter packs are offered in the editor too**, from the header's
  menu, from an empty catalog above "Your own categories", and from the
  panel; "Add the whole category" opens the same price list for a library
  category's products. The list is onboarding/0017's: a typed price adds
  its product, a blank one skips it, one that does not read blocks the
  button, the products the catalog has are dimmed without a field, and the
  button counts the items it adds. Here the prices are in the account's
  currency and the VAT is its country's; a pack can be switched for
  another, the prices typed kept. On a wide window the list is a centred
  card 640 wide; on either, only the products scroll, the title, the pack
  switch, the hint and the buttons staying in place. The items and their new categories are
  written in one batch (`createStarterItems`), and a product added there
  leaves the queue.

## Alternatives considered

- **Sending a pick to whichever create row has the cursor** (this
  record's first version): the cursor returns to the name after every save,
  so a merchant done typing and browsing the library found picks landing in
  the last section typed into rather than in the product's own category.

- **Adding a picked product at once and asking for its price later**: it
  would sell for 0, or at a price nobody typed, until the merchant came
  back to it, which catalog/0012 rules out.
- **Making the category on the click**: a merchant browsing the library
  would leave empty categories behind.
- **Keeping the queue in the database**: it would sync half-typed rows to
  every device, and a queue is minutes of work; asking before leaving keeps
  it from being lost by accident.
- **Checkboxes in the price list**: onboarding/0017's reasons hold.

## Consequences

- A phone, or a window too narrow for the panel, reaches the library
  through the create row's suggestions and the starter packs, and queues
  products through a saved library item's related products (catalog/0012).
- Anything that removes the editor while rows wait is held for the
  question, the end of a PIN session included on a device whose home is
  not its sales (access/0005): the question then stands over the PIN
  screen.
- The starter pack's state names its source, a pack or a library category
  (`StarterSource`), so onboarding and the editor price both the same way.
- A hardware scan acts and types nothing: the code it typed into a focused
  create or queued row is taken back out, and its closing Enter saves no
  row (catalog/0010).

## Enforced by

- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > queues a product once, and never one the catalog has`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > drops one row, those a starter pack added, or all`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > keeps a row's typed price and chosen VAT rate`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > goes on to the next row still missing a price, wrapping round`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > sends a product to the section whose create row has the cursor and something typed`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > leaves a product to its library category while the row with the cursor is empty`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > else to the merchant's category of the library category's name, diacritics aside, else a new one`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > library products queued for a price (catalog/0011) > shows a row for a category not made yet in a section of its own, until one spells it`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a hardware scan in the editor (catalog/0010) > takes the code it typed back out of a field`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > lists a library category's products the library still suggests, for adding the whole category`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > counts the products a pack adds: those with a price that reads`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > reads the prices in the account's currency, with its country's VAT`
- `packages/app-shared/src/library-product-prefill.test.ts > libraryCategoryChoice > matches a category spelt without the library's diacritics`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > createStarterItems > writes the new categories and the items in one batch`

The panel, the queued rows' keyboard and the question before leaving are
driven end to end by `apps/native-app/e2e/flows/catalog/editor-library-queue.yaml`
on a wide web window, which `check:decisions` cannot list.
