# 0016 An account that asks for VAT rates sells no line and saves no item without one

Status: accepted
Date: 2026-12-03

## Context

A VAT payer's tax document ties every line to its rate (ZDPH § 29 odst. 1
písm. k)), and a document cannot invent one. Until now a line could reach a
payment without a rate: `catalog/0001` lets a VAT payer save a priced item
without a rate, and the cart added such an item as it was.

An item priced below zero is a discount and never carries a rate
(`catalog/0002`).

Documents are issued only by an account whose rule says so
(`business-identity/0002`). A VAT payer who issues documents from another
till must keep selling as today.

## Decision

An account asks for VAT rates while it is a VAT payer and issues documents
(`asksForVatRates`). On such an account, and on no other:

- **At the till.** Adding a catalog item that has no rate and is not a
  discount asks for the rate of that line first. The chosen rate is written
  on the line's `item` row, where every other rate lives, and the catalog
  item stays as it is, and the question names the item as its tile does. A
  dismissed question adds nothing. The same item added again to the same
  bill takes the rate its line already carries, so three quick taps ask
  once. While the question is up, a scanned code is not taken, as behind a
  confirmation, and leaving the screen or the account dismisses it.
- **In the catalog.** `validateCatalogItemPricing` refuses an item that has
  no rate and is not a discount (`ItemWithoutTaxRate`), so the item form,
  the create rows of Finito's catalog editor (`catalog/0010`), the inline
  edits and the CLI refuse alike. A starter pack that holds such a product
  is refused whole, with a message of its own that says to add the rate. As in `catalog/0001` the rule
  is judged when the price or the rate is saved: an older item without a
  rate keeps taking other edits. The catalog list marks every item it would
  ask about. The table of Finito's editor on a wide window shows each item's
  rate in a column of its own and adds no mark.

This narrows `catalog/0001`, which keeps holding on every other account.

## Alternatives considered

- **Holding the document until staff gives the rate on the payment
  detail.** The guest is gone by then, and the person at the till is the one
  who knows what was sold.
- **Refusing to add an item without a rate.** A till that refuses a sale is
  worse than one that asks one question.
- **Asking on every tap.** Three taps on one cake would ask three times for
  a rate staff has just given.
- **A rule for every VAT payer.** It would change the till of a merchant who
  issues documents elsewhere and never switched them on here.

## Consequences

- A question at the till slows a sale. It appears only for an item the
  merchant left without a rate, and the catalog marks those items so they
  get fixed once.
- A bill opened before documents were switched on, an older app on another
  device and the CLI can still sell a line without a rate. Its document
  waits.
- A manual amount carries no rate. On upstream main only the CLI adds one.
- An account with no active rate cannot answer the question, which then
  says to add a rate in Settings first. Such an account sells no item
  without a rate until it has one.

## Enforced by

- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > asksForVatRates > asks on a VAT payer's account that issues documents`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > asksForVatRates > does not ask a VAT payer whose documents switch is off`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > asksForVatRates > does not ask a VAT payer whose experimental feature is off`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > asksForVatRates > does not ask a non-payer that issues documents`
- `packages/core/src/modules/bill/bill-actions.test.ts > bill actions > gives a line the rate staff chose where its catalog item has none, and leaves the catalog item as it is`
- `packages/core/src/modules/item/item-utils.test.ts > rateCatalogItemSellsAtOnBill > finds the rate a line of the same catalog item already carries`
- `packages/core/src/modules/item/item-utils.test.ts > rateCatalogItemSellsAtOnBill > finds none on an empty bill or where only another item carries a rate`
- `packages/app-shared/src/tax-rate-prompt.test.ts > tax rate prompt queue > answers prompts in the order they were asked`
- `packages/app-shared/src/tax-rate-prompt.test.ts > tax rate prompt queue > dismissing answers every waiting prompt with no rate`
- `apps/web-app/src/hooks/use-confirm-dialog.test.ts > useIsConfirmDialogOpen > is true while only a tax rate prompt is queued`
- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > validateCatalogItemPricing > refuses a priced item without a VAT rate on an account that asks for rates`
- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > validateCatalogItemPricing > takes a discount without a VAT rate on an account that asks for rates`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item on an account that asks for rates > refuses a new item, a new price and a cleared rate without a VAT rate, and still renames an older item`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item on an account that asks for rates > saves an item without a VAT rate while only the documents switch is off`
- `packages/app-shared/src/catalog-item-form-schema.test.ts > parseCatalogItemForm > refuses a priced item without a VAT rate at the price where the account asks for rates`
- `apps/native-app/src/features/catalog/items/catalog-editor.test.ts > a create row's submit (catalog/0010) > refuses a priced row without a VAT rate on an account that asks for rates`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item on an account that asks for rates > refuses a starter pack whole when a priced product of it has no VAT rate of the account's`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > the item form refuses an item without a rate and the catalog marks an older one, which still takes a new name`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer with documents off and a non-payer that issues documents are not asked`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > an account that asks and has no rate is told to add one, and sells nothing without it`
