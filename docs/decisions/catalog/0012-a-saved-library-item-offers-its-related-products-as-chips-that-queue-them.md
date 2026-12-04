# 0012 A library product prefills an item's name, VAT and category, never its price, and a saved one offers its related products as chips that queue them

Status: accepted
Date: 2026-12-04

## Context

catalog/0007 decided what a picked library product fills in a create form
and that a library item saved from Settings' create form opened from the
items list offers its related products: the list showed a card "Add also"
with up to five of them, each chip opening the create form filled from
that product. In Finito the items list is now the catalog editor
(catalog/0010), which types an item per row and queues library products in
their sections until the merchant prices them (catalog/0011). A chip that
opens the ten-field form again, one product at a time, is the trip the
editor was made to spare; and on a phone, where the library panel does not
show, the related products are the one way left to queue library products
for a price. This record restates catalog/0007 with that rule changed.

What catalog/0007 rested on still holds. The product library knows each
product's category and its VAT in each country it covers, in hundredths of
a percent; the account has its own tax rates (seeded for its country,
archived or added by the merchant) and its own categories, which may be
spelt otherwise. Prices are the merchant's alone: they differ from café to
café, and an item sold at a price nobody typed is money the merchant did
not ask for. A merchant who adds an espresso most likely sells a
cappuccino too, and the library lists each product's related products for
that.

## Decision

Supersedes catalog/0007.

- **Picking a library product fills the name, the library product, the VAT
  rate and the category** of the create form (`libraryProductPrefill`), and
  nothing else:
  - the name in the device's language, and the product's id as the item's
    `libraryProductId` (catalog/0009);
  - the VAT rate: the account's active tax rate whose percentage equals the
    library's for the account's country (`libraryVatRateFor`). With no
    such rate, no country the library covers, or no value for it, the form
    keeps its own default. An account that is not a VAT payer is matched
    the same way: its country's rates are seeded with it, and the form
    saves the rate picked as it saves any rate it offers (catalog/0001);
  - the category: the merchant's category that spells the library
    category's name, case, surrounding spaces and then diacritics aside
    ("Kava" for the library's "Káva", an exact spelling preferred), else
    that name as a new category, made when the item is saved
    (catalog/0004).
- **A pick never overrides the merchant's own choice.** The VAT rate and
  the category are filled only while the merchant has not set them by hand
  since the form opened (`libraryPrefillFields`); a field the merchant left
  alone follows each pick, back to the form's own value where the product
  has none, so an earlier pick's value does not outlive it.
- **The price is never prefilled.** The library carries no prices, and the
  form's price field stays as the merchant left it; a library product
  queued for a price waits until the merchant types one (catalog/0011).
- **A library item saved in the catalog editor offers its related
  products as chips under its section's create row.** After a library item
  is saved in Finito's catalog editor (from a section's create row, from a
  queued row, or from the full create form the editor's header menu or a
  scan opened, which returns to the editor naming it, `?added=`), "Add
  also:" lists up to five of its related products under the create row of
  that item's section, in the library's order, leaving out those the
  catalog already has (by `libraryProductId`), those already queued, and
  those the library retired or does not know (`relatedChips`). The item
  saved last offers them: a later library item's chips take their place,
  and an item typed without the library leaves them as they are
  (`relatedAfterSave`).
  - **A chip queues its product for a price; it opens no form and never
    prices it.** The product waits in a row as one picked in the library
    panel (catalog/0011), named, linked and at the library's VAT for the
    account's country, else the account's default (`pendingItemOf`): in
    the saved item's section when the library files both products in one
    library category, for the merchant may have filed the library's
    "Coffee" under a category of their own (`relatedItemCategoryId`); else
    where a library pick goes, the merchant's category spelling the library
    category's name or a new one made with its first saved row
    (`pendingDestination`), never the section the cursor is in. A queued
    product leaves the chips.
  - The chips go when dismissed (×), when nothing is left to offer, or once
    the editor is left, an item's form opened over it included.

## Alternatives considered

- **A chip opening the create form** (catalog/0007): a ten-field form per
  product, which the editor exists to spare, and on a phone the only way
  to a related product.
- **A chip following the cursor, as a pick in the library panel does**:
  after a save the cursor is back in the saved item's section, so every
  chip would land there, a croissant among the coffees.
- **Adding the related products at once, in one tap**: each would need a
  price the merchant did not type.
- **Prices in the library, or a suggested price**: prices are local and
  change, and a prefilled price is one the merchant may never look at.
- **Mapping the library's VAT to the account's rate by name or by kind**
  ("reduced"): names are the merchant's to edit and kinds differ by
  country; the percentage is what a receipt states.

## Consequences

- Finito alone: Payky's web app has no product library yet
  (`docs/product-library.md`).
- Only the catalog editor offers related products. The full form returns to
  it naming the item only when the editor opened it and the item came from
  the library (`newItemReturn`); the bill's create-item dialog, and the
  create form the bill's empty state opens, return to the bill, which has
  no place for the chips. The full form no longer takes a product from its
  route: nothing opens it filled from one.
- A phone queues library products too, so it can have rows waiting for a
  price, and leaving the editor then asks first (catalog/0011).
- The chips stand under the saved item's section; a library item saved
  through the full form into a section further down is not scrolled to.
- A library VAT value the account has archived or never had leaves the
  form's or row's default, which the merchant then sees and may change;
  the library's values are confirmed by an accountant before a release
  (`docs/product-library.md`).
- A merchant who renamed their category keeps getting the library's name
  as a new category unless the names match; the related chips carry the
  merchant's own category across where the library files both together.

## Enforced by

- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > fills the name in the device's language and the library product's id`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > picks the account's active VAT rate the library gives for its country`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > keeps the form's VAT rate when the account has no rate of that percentage`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > chooses the merchant's category of the library category's name`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > adds the library category's name when no category spells it`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product fills the create form > leaves the category alone for a category the library does not name`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product's fields in a form the merchant has touched > fills the VAT rate and category the merchant has not chosen`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product's fields in a form the merchant has touched > keeps a category the merchant already chose`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product's fields in a form the merchant has touched > keeps a VAT rate the merchant already chose`
- `packages/app-shared/src/library-product-prefill.test.ts > a picked library product's fields in a form the merchant has touched > replaces what an earlier pick filled, back to the form's own value where the product has none`
- `packages/app-shared/src/library-product-prefill.test.ts > libraryCategoryChoice > matches a category spelt without the library's diacritics`
- `packages/app-shared/src/library-product-prefill.test.ts > libraryCategoryChoice > prefers the category spelt exactly over one without diacritics`
- `packages/app-shared/src/library-product-prefill.test.ts > a related product's chip > files it under the item just created's category when the library puts both in one`
- `packages/app-shared/src/library-product-prefill.test.ts > a related product's chip > lets the library decide for a product of another library category or an uncategorized item`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > libraryVatRateFor > picks the account's active rate of the library's percentage for its country`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > libraryVatRateFor > picks nothing when the account has no rate of that percentage`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > libraryVatRateFor > picks nothing for an account without rates or outside the library's countries`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > libraryVatRateFor > picks nothing when the product has no rate for the country`
- `packages/core/src/modules/tax-rate/tax-rate-utils.test.ts > findActiveTaxRateByPercentage > finds the active rate of exactly that percentage`
- `packages/core/src/modules/tax-rate/tax-rate-utils.test.ts > findActiveTaxRateByPercentage > skips an archived rate of that percentage`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > relatedSuggestions > offers the related products in their listed order`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > relatedSuggestions > leaves out retired and unknown products`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > relatedSuggestions > leaves out products the catalog already has`
- `packages/core/src/integrations/product-library/product-library-utils.test.ts > relatedSuggestions > offers nothing once the catalog has them all`
- `apps/native-app/src/features/catalog/items/new-item-return.test.ts > where the create form goes once it saved > returns to the items list naming a library item when the list opened the form`
- `apps/native-app/src/features/catalog/items/new-item-return.test.ts > where the create form goes once it saved > goes back to whatever else opened it, the bill's empty state included`
- `apps/native-app/src/features/catalog/items/new-item-return.test.ts > where the create form goes once it saved > goes back for an item not from the library`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > offers up to five related products in the library's order, leaving out retired and unknown ones`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > leaves out the products the catalog has and those queued, and offers nothing once none is left`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > waits for the saved item to reach the catalog`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > queues a chip in the saved item's category when the library files both together, else where a library pick goes`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > follows the library item saved last, and keeps the chips for an item typed without the library`
- `apps/native-app/src/features/catalog/items/pending-items.test.ts > a library item's related products in the editor (catalog/0012) > queues a chip named in the device's language, at the library's VAT for the country, never priced`

The chips are driven end to end on a phone-width web window by
`apps/native-app/e2e/flows/catalog/editor-related-products.yaml`, which
`check:decisions` cannot list; that the editor clears them once left is
held by review.
