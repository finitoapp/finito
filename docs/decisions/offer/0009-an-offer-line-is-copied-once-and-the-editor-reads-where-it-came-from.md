# 0009 An offer line is copied from a catalog item once, and the editor reads where it came from

Status: superseded by offer/0012
Date: 2026-12-01

## Context

offer/0002 made a line a one-time copy of a catalog item and kept the
item's id in `catalogItemId` without ever reading it. Entering a menu item
by item, section by section, takes many steps, and nothing stopped the
same item from being added twice. The catalog already groups its items into
categories, which match a menu's headings (Soups, Mains) most of the time.

## Decision

This narrows offer/0002, which it restates so nothing of it is lost.

- **A copy, once.** Picking catalog items for a section copies each one's
  name, description, currency, price and library product (offer/0005) into
  a new `offerLine`, appended after the section's last, all in one batch.
  The action is handed the item's values and never looks the item up again.
- **The offer's own.** From then on the line is edited in the offer
  (`updateOfferLine`: name, description, price and availability), and no
  change to the catalog item, its deletion included, reaches it. Duplicating
  an offer copies its lines as they are.
- **`catalogItemId` is read by the editor, never shown.** It keeps the item
  a line was copied from, and the editor reads it (`offerCatalogItemIds`
  over `offerDetailQuery`) to mark the catalog items already in the offer,
  so they are not added twice. It is still never shown, in Finito or on the
  site, and nothing is ever synced from the item through it.
- **A category adds a whole section.** `addOfferSection` takes catalog items
  as well as a name: the section and its lines are written in one batch, in
  the order given. Finito uses it to add a catalog category as a section
  named after it with all its items, and to add an item to the section named
  after its category, creating that section when the offer has none. The
  section's name is a copy too: renaming the category does not reach it.
  `createOffer` takes such sections too, written with the offer in one
  batch, for a new menu made from every category at once.
- **Discounts are left out** (catalog/0002): an item priced below zero takes
  money off a bill and has no place on a menu. The picker does not list
  them, and the actions drop any they are handed, so a whole category never
  brings one in.

## Alternatives considered

- **Live prices kept in sync from the catalog** (from offer/0002): the site
  cannot read the catalog, so a job would still have to copy every change
  into the offer owner, a menu already published would change under the
  guests reading it, and a line could never differ from its item.
- **Free lines outside the catalog** (from offer/0002): left out, so a dish
  is typed once, in the catalog, and every menu reuses it. `catalogItemId`
  is nullable, so free lines need no new column if they come.
- **Marking items by name**: two items may share a name, and a line renamed
  in the offer would no longer match. The id is already stored.
- **A section linked to its category**: a link would invite syncing, which
  the first alternative rules out; the category only names the section once.

## Consequences

- A catalog price change does not reach an offer: the merchant edits the
  line, or adds the item again.
- `catalogItemId` may name an item since changed or deleted. A deleted item
  is simply not in the catalog to be marked; nothing else relies on it.
- An item is marked once it is anywhere in the offer, in any section, so
  adding it to a second section is a deliberate choice the editor may still
  allow.
- What is copied is public under the offer owner (offer/0001); the item's
  other fields (SKU, scan code, VAT rate, category) are not copied.

## Enforced by

- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > copy catalog items into lines appended after the section's last`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > add a section with its lines in the order given, after the offer's last, discounts left out`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > create an offer with its sections and their lines in the order given, discounts left out`
- `packages/core/src/modules/offer/offer-utils.test.ts > offerCatalogItemIds > collects the catalog items the lines were copied from`
- `apps/native-app/src/features/offers/catalog-sections.test.ts > catalogSections > groups by category in its order, the uncategorized last, without discounts or empty groups`

No test changes a catalog item after the copy: the actions are handed the
item's values and look nothing up, and nothing shows `catalogItemId`, which
review keeps so.
