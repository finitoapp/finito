# 0012 An offer line is typed, and the catalog suggests

Status: accepted
Date: 2026-12-01

## Context

offer/0009 made every line of an offer a copy of a catalog item, so a dish
had to be in the catalog, with its VAT rate and the rest of what the till
needs, before it could go on a menu. A daily menu is mostly dishes cooked
for that day only: the merchant knows their names and prices and wants to
type them in as they are, not file each one in the catalog first. The
catalog still holds the dishes served every day, and typing their names
again should not make them drift from it.

## Decision

This supersedes offer/0009, which it restates so nothing of it is lost.

- **A line is typed.** At the end of each section a new line is typed: a
  name, then a price, each taken on the keyboard's submit, so dish, price,
  dish, price go in without a tap. `addOfferLines` writes it, with
  `catalogItemId` and `libraryProductId` `null`, no description, and the
  account's currency (`getFiatCurrency`), appended after the section's last
  line in one batch like any other. A typed line is the offer's own and is
  not on the till: nothing is added to the catalog.
- **The catalog suggests.** While the name is typed, the catalog items it
  may be are offered under it (`suggestCatalogItems`: name or internal name,
  case and diacritics ignored, a name starting with it first, at most five,
  discounts left out), those already in the offer checked. Picking one
  copies that item as below; a plain submit goes on to the price, so what
  is typed wins. The catalog panel and its sheet stay as a shortcut.
- **A copy, once** (from offer/0009). A line made from a catalog item copies
  its name, description, currency, price and library product (offer/0005),
  and the action is handed the item's values and never looks the item up
  again.
- **The offer's own** (from offer/0009). From then on the line is edited in
  the offer (`updateOfferLine`: name, description, price and availability),
  and no change to the catalog item, its deletion included, reaches it.
  Duplicating an offer copies its lines as they are.
- **`catalogItemId` is read by the editor, never shown** (from offer/0009).
  It keeps the item a line was copied from, and the editor reads it
  (`offerCatalogItemIds` over `offerDetailQuery`) to mark the catalog items
  already in the offer. It is never shown, in Finito or on the site, and
  nothing is ever synced from the item through it.
- **A category adds a whole section** (from offer/0009). `addOfferSection`
  and `createOffer` take lines as well as a name, written in one batch in
  the order given: "Add the whole category" adds a catalog category as a
  section named after it with all its items, and an item goes to the
  section named after its category, made when the offer has none. The
  section's name is a copy too.
- **Discounts are left out** (from offer/0009, catalog/0002): neither the
  picker nor the suggestions list them, a typed price is taken without a
  sign, and the actions drop any line priced below zero.

## Alternatives considered

- **Every dish in the catalog first** (offer/0009): it keeps one place for
  a dish, but a dish cooked once would sit in the catalog, and on the till,
  for good, and filling in a whole item for a menu line is the step that
  made building a menu slow.
- **A typed line added to the catalog too**: it would need a VAT rate and a
  category the menu has no use for, and would fill the till with the day's
  dishes.
- **Picking the first suggestion on Enter**: a new dish whose name starts
  like a catalog item's would become that item without the merchant
  noticing. A suggestion is picked only on purpose.
- **Live prices kept in sync from the catalog** (from offer/0002): the site
  cannot read the catalog, a menu already published would change under the
  guests reading it, and a line could never differ from its item.

## Consequences

- A typed line has no picture: only a line copied from a catalog item
  linked to the product library shows one (offer/0005).
- A typed line is in the account's currency at the time it is typed; a
  later change of the account's currency does not reach it.
- A catalog price change does not reach an offer: the merchant edits the
  line, or adds the item again. `catalogItemId` may name an item since
  changed or deleted; nothing else relies on it.
- An item is marked once it is anywhere in the offer, in any section, and
  may still be picked again, for a second section.
- What is written is under the offer owner (offer/0006) and reaches a
  site as pushed content once the site's form picks the offer; a copied
  item's other fields (SKU, scan code, VAT rate, category) are not copied.

## Enforced by

- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > add a typed line, from no catalog item, after the section's last`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > copy catalog items into lines appended after the section's last`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > add a section with its lines in the order given, after the offer's last, discounts left out`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > create an offer with its sections and their lines in the order given, discounts left out`
- `packages/core/src/modules/offer/offer-utils.test.ts > offerCatalogItemIds > collects the catalog items the lines were copied from`
- `apps/native-app/src/features/offers/catalog-sections.test.ts > catalogSections > groups by category in its order, the uncategorized last, without discounts or empty groups`
- `apps/native-app/src/features/offers/catalog-sections.test.ts > suggestCatalogItems > matches the name or internal name without case or diacritics, the name's start first, discounts out`

No test drives the editor's keyboard flow or changes a catalog item after
the copy: the actions are handed the values and look nothing up, and
nothing shows `catalogItemId`, which review keeps so.
