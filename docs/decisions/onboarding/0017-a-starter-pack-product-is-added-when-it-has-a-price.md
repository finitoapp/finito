# 0017 A starter pack product is added when it has a price

Status: accepted
Date: 2026-12-04

## Context

onboarding/0013 offered a starter pack on onboarding's last step with every
product checked and an empty price each, and kept Finish unavailable until
every checked product had a price: skipping a product took unchecking it.
A café picking a pack of forty products it half sells had to touch every
row twice, once to price or uncheck it, and a merchant who typed nothing
could not finish at all without going back to "Start empty". The catalog
editor (`docs/plans/catalog-editor.md`) is to offer the same packs after
onboarding too, so the rule has to read the same wherever a pack is priced.
What onboarding/0013 kept from the library still holds: a price is the
merchant's, and an item sold at a price nobody typed is money taken that
nobody asked for.

## Decision

Finito first; Payky's web app follows from the same app-shared code.
Supersedes onboarding/0013.

- **A typed price adds the product; a blank price skips it.** A picked pack
  lists its products, grouped under their library category, each with its
  picture and an empty price field in the account's currency. There are no
  checkboxes. A price reads as a catalog price does: 0 included
  (catalog/0001), never negative or anything the currency cannot hold.
  Typing no price adds nothing, and finishing is not held back for it.
- **A typed price that does not read blocks adding the pack.** Its field is
  marked and the merchant is told to fix or clear it, so nothing typed
  silently goes missing.
- **The list says how many items it adds,** one per product with a price
  that reads, and Enter in a price goes on to the next blank one. A
  library category's heading also gives the VAT rate its products share in
  the account's country ("VAT 12 %"), and none when they differ
  (`starterPackGroupVat`); each price field names its currency as the
  catalog's rows write it ("Kč").
- **A product the catalog already has**, by its library product
  (catalog/0006), is listed dimmed as in the catalog, takes no price and is
  never added again. A new account's catalog is empty, so on onboarding
  every product takes a price.
- **Prices typed stay with their product while the pack is open,** so
  picking another pack and coming back, or "Start empty" and back, loses no
  typing; only the picked pack's products are ever added.
- **The items are created as onboarding/0013 created them:** named and
  categorized in the device's language, in the order the list shows them,
  each with its `libraryProductId` and the account's active tax rate of the
  library's VAT for the account's country, or none when the account has no
  such rate. Products of one library category share one category, the
  merchant's category of that name or one made at the end. A pack's new
  categories and items are written in one batch, judged first: one item its
  pricing rules refuse (a product given away for 0 without a VAT rate,
  catalog/0001) writes no category and no item.

On onboarding's last step, as onboarding/0013 had it:

- **Starter packs are offered to a new account selling from items.** Under
  the "Bills" choice of "How do you sell?", "Start with a menu" lists the
  library's packs (Café, Bistro, Bar, named in the device's language) beside
  "Start empty". They are not offered on the keypad choice, to an account
  being opened (restore, transfer, from Payky), nor to a restored phrase set
  up afresh, whose catalog may still be on a relay; nor while the library is
  not loaded (catalog/0005), in which case the step is as it was.
- **"Start empty" is the initial choice,** and the catalog then starts
  empty.
- **The pack is priced in the onboarding currency, CZK, with the VAT of
  the onboarding country, CZ** (onboarding/0001).
- **A picked pack the library stops offering blocks Finish.** When a
  fresher copy of the library replaces the one the step opened with and no
  longer has the picked pack, the section asks to pick again instead of
  finishing with an empty catalog the merchant did not choose.
- **The pack lands in the batch that marks the account onboarded.**
  `finishOnboarding` judges the whole pack once the tax rates are seeded
  and before anything of it is written, then writes its new categories,
  every item and the settings row in one batch, so the pack and the
  onboarded account land together or not at all. A refused item leaves the
  account not onboarded, so the wizard can finish again; the merchant is
  told to price it otherwise or clear it. A finish cut short after the
  settings row is written is a finished onboarding; one cut short before it
  left no pack behind, so finishing again creates each category and item
  once.

## Alternatives considered

- Keeping the checkboxes with "every checked product needs a price"
  (onboarding/0013): every product the merchant does not sell costs a tap,
  and the pack cannot be added part-priced.
- Dropping an unreadable price as if it were blank: the merchant would see
  a price typed and find no item.
- Preselecting a pack, or prices from the library: as onboarding/0013 said,
  the catalog would hold products or prices the merchant did not choose.

## Consequences

- The pack's state is `{ source, prices }` (`StarterPackState` in
  `packages/app-shared/src/starter-pack.ts`), its source a pack or, for the
  catalog editor's "Add the whole category" (catalog/0011), a library
  category; `starterItems` reads the items to create for a currency, a
  country and the catalog's library products, and onboarding passes CZK,
  CZ and none, the catalog editor the account's own.
- The planning moved to the catalog module (`planStarterItems`,
  `createStarterItems` in `catalog-item-actions.ts`), so a pack can be added
  outside onboarding in one batch of its own; `finishOnboarding` folds the
  plan into its settings batch.
- The writes before the pack (the legal entity, the seeded tax rates, the
  payment accounts) are their own batches and may land without it; each is
  skipped once its row exists or is a singleton upsert, so a second finish
  repeats none of them.
- A pack offers only the products the library still suggests; a pack left
  with none is not offered.

## Enforced by

- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > starts with no starter pack`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > offers starter packs only to a new account selling from items once the library has loaded`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > lists a pack's suggestable products in its order, named in the device language`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > finishes with an empty catalog when no price is typed`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > submits only the products with a typed price, 0 included`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > cannot finish while a typed price does not read, until it is fixed or cleared`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > names and categorizes the items in the device language, with the library's VAT for the account's country`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > submits no starter items when selling on the keypad`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > submits no starter items when starting empty, and keeps the prices typed`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > submits no starter items without a library or for an account being opened`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > cannot finish when the picked pack is no longer offered`
- `packages/app-shared/src/starter-pack.test.ts > starter packs on the last step > keeps the prices typed while switching packs`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > groups a pack's products by library category, each where the pack first lists it`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > leaves out the products the catalog already has, whatever was typed for them`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > reads the prices in the account's currency, with its country's VAT`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > counts the products a pack adds: those with a price that reads`
- `packages/app-shared/src/starter-pack.test.ts > starter pack prices > heads a group with the VAT rate its products share in the account's country`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > starterPackProducts > lists a pack's products in order, without the retired ones`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > createStarterItems > creates the items after the last one, in the categories they name, at the account's VAT rates`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > createStarterItems > writes the new categories and the items in one batch`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > createStarterItems > writes no category and no item when one breaks the pricing rules`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > createStarterItems > writes nothing for no items`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > creates the starter items with their categories and VAT rates`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > keeps the starter items' prices exactly as the merchant typed them`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > creates no catalog items without starter items`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > writes the starter categories and items in the batch that marks the account onboarded`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > a refused starter pack leaves the account not onboarded and writes no categories or items`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > finishOnboarding starter items > finishing again after a refused pack creates each category and item once`
