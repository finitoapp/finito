# 0005 An offer line shows the library picture of the item it was copied from

Status: accepted
Date: 2026-11-30

## Context

A menu (offer/0002) lists dishes by name and price, and a guest reading it
on the business site (offer/0003) sees a wall of text. Catalog items already
show a picture, and only one from the product library, through their
`libraryProductId` (catalog/0006). The site cannot read the catalog, which
lives under the app owner (offer/0001), so a line can show a picture only
from what is written under the offer owner.

## Decision

- **Copied once, as the rest of the line.** `offerLine.libraryProductId`
  holds the library product of the catalog item the line was copied from;
  `addOfferLines` copies it with the name and the price, and duplicating an
  offer copies it with the line. No change to the item reaches it later.
- **Resolved where it is shown, never stored as a URL.** As an item's
  picture (catalog/0006), the line's is looked up in the loaded library each
  time it is drawn, so a picture the library draws again reaches every menu.
  A line without a library product, one the library does not know or has no
  picture for, or no library loaded, shows no picture and renders as
  before.
- **Unlinked, never relinked.** The line's sheet in Finito names its library
  product with "Unlink from library", which sets `libraryProductId` to
  `null` (`updateOfferLine` takes only `null`): the line has no picture from
  then on. A line is never linked to another product.
- **Finito.** The catalog item picker and the offer's sections lead every
  row with the catalog list's slot, the picture or the tag icon, while the
  library is loaded.
- **The business site.** The menu page loads the library
  (`PRODUCT_LIBRARY_BASE_URL`, `https://products.finito.fit` by default) with
  each rebuild and shows a line's picture beside its name and price, a
  large rounded square (112 px on a phone, 160 px from 640 px) in every
  size the library publishes, greyed while the line is sold out. A library that fails to load leaves
  every line without a picture and is never an error; a failed read of the
  offers still throws (offer/0003).
- **Rows written before the column** read as having no library product
  (`toOfferRows`).

## Alternatives considered

- **Copying the picture's URL into the line**: a picture the library draws
  again would never reach the menus made before it (catalog/0006).
- **Reading the item's link when the menu is shown**: the site cannot read
  the catalog, and a line is the offer's own once copied (offer/0002).

## Consequences

- The library product's id is public under the offer owner, as the rest of
  the line is; a library id names a product, nothing private.
- Each rebuild of a menu page downloads the whole library (about 52 KB)
  beside the offers, at most once a minute (ISR).
- Pictures load from the library's host directly, not through Next's image
  optimizer: they are published sized and content-addressed.

## Enforced by

- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > copy each item's library product into its line, and a duplicate keeps it`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > unlinking a line from its library product clears it, the rest kept`
- `packages/core/src/runtime/business-site-reader.test.ts > toOfferRows > reads a line written before it had a library product as having none`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > shows a line's library picture beside it, greyed when sold out, and none without one`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > shows the lines without pictures when the library cannot be loaded`

No test reads Finito's picture slot in the picker and the offer's sections,
nor its Unlink button; both reuse the catalog's components.
