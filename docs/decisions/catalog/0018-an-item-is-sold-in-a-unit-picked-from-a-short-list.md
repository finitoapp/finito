# 0018 An item is sold in a unit picked from a short list

Status: accepted
Date: 2026-12-16

## Context

Every item was sold by the piece. A yard sells cement by the kilogram,
gravel by the tonne and work by the hour, and a customer's document has to
say how much of what was sold. Invoicing apps and e-invoices name a unit by
its UN/ECE Rec 20 code, such as `KGM`.

## Decision

- `catalogItem.unit` is `null` for a piece, or a Rec 20 code. The form offers
  ks, g, kg, t, ml, l, m, m², m³ and hod, and starts on ks. A code this version does
  not know, set by a newer one, is shown as it is and kept on a save.
- `unitAmount` is always the price of one unit. `unitQuantity` is what one
  tap, one scan, plus and minus move a line by, and 1 when it is empty: a
  25 kg bag of cement is priced per kilogram with the quantity 25.
- A quantity is above zero, with up to three decimals, a comma or a dot. A
  quantity of pieces is a whole number. The same rule holds for what the
  item stores, the till, a split, a refund and the items named for a partial
  payment, where it narrows the whole pieces of `tax-document/0019`. The core
  refuses to sell any other (`UnitQuantityInvalid`), the CLI included.
- The form writes the unit and the quantity together. Where two devices still
  merge into 2.5 pieces, a tap adds 1 and the dialog starts on 1. Plus and
  minus move a line by 1 once its item sells in another unit.
- The sold `item` keeps its unit, so changing the catalog item never changes
  a past bill or document. The unit enters the hash of the `item` id only
  when it is set, so an item without one keeps the id it always had.
- A quantity is shown with its unit on the bill, the payment, a refund, the
  statistics and every document, which names it in Czech. A line in pieces
  reads as before.
- Quantities in different units are never added up. A bill's item count adds
  its pieces and counts a line in another unit as one. The statistics list
  one quantity per unit.

## Alternatives considered

- **A unit typed as text.** `kg`, `Kg` and `kilo` would be three units to the
  statistics and none to an e-invoice.
- **The whole code list, or a library of it.** Over two thousand units to
  pick from, where a shop needs eight.
- **The price of a bag beside the price of a kilogram.** Two prices of one
  item can disagree.

## Consequences

A device on an older version sells a tap of cement as 1 and shows no unit.

## Enforced by

- `packages/app-shared/src/unit-labels.test.ts > the unit select starts on pieces and keeps a unit it does not know`
- `packages/app-shared/src/unit-labels.test.ts > a line names its unit, pieces keep the bare count`
- `packages/app-shared/src/catalog-item-form-schema.test.ts > an item's price, unit and quantity > refuses the quantity %j of an item in %s`
- `packages/app-shared/src/quantity-entry.test.ts > says at most three decimals for a weight and whole numbers for pieces`
- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > what one tap adds > is the stored quantity, or 1 without one`
- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > what one tap adds > is 1 when two devices merged into a quantity the unit cannot hold`
- `packages/app-shared/src/sale-question.test.ts > the answer > starts on 1 when the stored quantity does not fit the unit`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a quantity the unit cannot hold > is refused at the sale, half a piece as a fourth decimal`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > plus and minus on a line > both move by 1 once the item sells in another unit`
- `packages/core/src/modules/catalog-item/catalog-item-actions.test.ts > catalog item sold by a unit > keeps its unit, quantity and switches, and refuses a quantity its unit cannot hold`
- `packages/core/src/modules/item/item-utils.test.ts > Evolu item identity helpers > an item without a unit keeps the id it had before units existed`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what the document lists > a document keeps the unit its goods were sold in when the merchant changes the item's`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > takes a part of a weighed line to the thousandth, valued at the line's price`
- `packages/core/src/modules/bill-line/bill-line-utils.test.ts > an item count adds up pieces and counts a line in another unit as one`
- `packages/core/src/modules/sales-stats/sales-stats-queries.test.ts > items and categories > keep pieces and tonnes of one category, and of one item, apart`
- `apps/web-app/e2e/sale-units.spec.ts > 2.35 t is split, paid and refunded in part`
