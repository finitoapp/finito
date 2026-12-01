# 0002 An offer line is copied from a catalog item once and is the offer's own from then on

Status: superseded by offer/0009
Date: 2026-11-30

## Context

A menu lists dishes the business sells, and the catalog already holds them
with their names, descriptions and prices. The catalog lives under the app
owner, which the business site never reads (offer/0001), and its items are
edited for the till. An offer is published to guests and read as it stands.

## Decision

- **A copy, once.** "Add items" on a section lists the catalog's items
  (`CatalogItemPicker`), and `addOfferLines` copies each picked item's name,
  description, currency and price into a new `offerLine`, appended after the
  section's last, all in one batch. It is handed the item's values and never
  looks the item up again.
- **The offer's own.** From then on the line is edited in the offer
  (`updateOfferLine`: name, description, price and availability), and no
  change to the catalog item, its deletion included, reaches it. Duplicating
  an offer copies its lines as they are.
- **`catalogItemId`** keeps the item a line was copied from. It is never read
  for display, in Finito or on the site.
- **Discounts are left out of the picker** (catalog/0002): an item priced
  below zero takes money off a bill and has no place on a menu.

## Alternatives considered

- **Live prices kept in sync from the catalog**: the site cannot read the
  catalog, so a job would still have to copy every change into the offer
  owner, a menu already published would change under the guests reading it,
  and a line could never differ from its item.
- **Free lines outside the catalog**: left out, so a dish is typed once, in
  the catalog, and every menu reuses it. `catalogItemId` is nullable, so free
  lines need no new column if they come.

## Consequences

- A catalog price change does not reach an offer: the merchant edits the
  line, or adds the item again.
- `catalogItemId` may name an item since changed or deleted; nothing relies
  on it.
- What is copied is public under the offer owner (offer/0001); the item's
  other fields (SKU, scan code, VAT rate, category) are not copied.

## Enforced by

- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > copy catalog items into lines appended after the section's last`

No test changes a catalog item after the copy: `addOfferLines` is handed the
item's values and looks nothing up, and nothing reads `catalogItemId` for
display, which review keeps so. No test reads that the picker leaves
discounts out.
