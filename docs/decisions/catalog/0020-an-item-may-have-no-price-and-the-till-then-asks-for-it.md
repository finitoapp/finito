# 0020 An item may have no price, and the till then asks for it

Status: accepted
Date: 2026-12-16

## Context

With Custom price on (`catalog/0019`) a stored price is only a suggestion,
and some items have none to suggest. Zero cannot stand for it: an item at
zero is given away (`catalog/0001`).

## Decision

- `unitAmount` may be `null`, which means no price. The form takes an empty
  price only with Custom price on. A discount always has an amount, since its
  sign is what makes it a discount (`catalog/0002`).
- The till asks for the price of an item without one even when the switch is
  off. Two devices can each make an allowed change, one turning the switch
  off and one removing the price, and the two merge into an item that has
  neither.
- The tile and the catalog list say that the price is set at the sale.
- The VAT rules for a price of zero (`catalog/0001`) do not judge a missing
  price. A rate is still required where the account asks for rates
  (`catalog/0016`). A price typed as zero is judged at the till: a VAT payer
  is asked for the rate the item lacks, whether the account issues documents
  or not. This widens `catalog/0016` for that one price.

## Alternatives considered

- **Hiding an item without a price from the till.** The merchant would look
  for it on the day two offline edits met.

## Consequences

Every reader of a catalog price handles its absence. A device on an older
version does not list an item without a price.

## Enforced by

- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > validateCatalogItemPricing > takes no price only where the till asks for one`
- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > validateCatalogItemPricing > keeps a discount's amount and an unpriced item's place above zero`
- `packages/app-shared/src/catalog-item-form-schema.test.ts > an item's price, unit and quantity > may leave the price out only when the till asks for it`
- `packages/app-shared/src/sale-question.test.ts > what the till asks for > the price of an item without one, its switch on or off`
- `packages/app-shared/src/sale-question.test.ts > what the till asks for > nothing for an item with a price, a free one included`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer with documents off is asked for the rate of a price typed as zero`
- `packages/app-shared/src/catalog-item-price.test.ts > catalogItemPrice > says the price is set at the sale where there is none`
