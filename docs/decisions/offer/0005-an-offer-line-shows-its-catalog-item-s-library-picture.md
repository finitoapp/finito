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
- **The business site.** The menu page (offer/0007) loads the library
  (`PRODUCT_LIBRARY_BASE_URL`, `https://products.finito.fit` by default) with
  each rebuild that shows an offer, and shows a line's picture beside its
  name and price, a large rounded square (112 px on a phone, 160 px from
  640 px) in every size the library publishes, greyed while the line is
  sold out. The pushed offer carries each line's `libraryProductId`
  (business-site/0010). A library that fails to load leaves every line
  without a picture and is never an error; a failed read of the site's
  store still throws (business-site/0009).
- **Rows written before the column** read as having no library product:
  the column is null in their rows, and a push carries it as such.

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
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > shows a line's library picture beside it, greyed when sold out, and none without one`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > shows sections and lines in order: a sold-out line struck through, hidden lines and empty sections left out`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > public offer > is composed from the offer's detail, in order and without ids`

No test reads Finito's picture slot in the picker and the offer's sections,
nor its Unlink button; both reuse the catalog's components. That the menu
page without a library shows no pictures is the second test above, which
renders it with the library failing.
