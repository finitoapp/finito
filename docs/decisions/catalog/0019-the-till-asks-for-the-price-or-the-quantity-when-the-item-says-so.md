# 0019 The till asks for the price or the quantity when the item says so

Status: accepted
Date: 2026-12-16

## Context

A delivery costs what the distance makes it cost, and nobody knows the
weight of a load of gravel before it is on the scale. The merchant had to
keep an item per price, or sell a manual amount without a VAT rate.

## Decision

- Two switches on the catalog item: Custom price (`customPrice`) and Custom
  quantity (`customUnitQuantity`). With one on, a tap or a scan opens a
  dialog before anything is added; with both on, one dialog asks for both.
  It shows the total and starts on what the item stores. An empty field
  cannot be sold, and closing the dialog changes nothing. A third switch
  asks for the name (`catalog/0022`).
- The price asked for is of one unit. The bill, the payment and the document
  carry the typed price, and the item's own stays. The core refuses a price
  for an item that does not ask for one (`asksForPrice`).
- The same item at two prices makes two lines. Plus on a line repeats that
  line, at its price and its VAT rate, without a question.
- A discount is typed without a sign and above zero, as in its form
  (`catalog/0002`), and needs `discard` like any discount (`access/0012`),
  asked for once the amount is confirmed. The question shows the amount, and
  so it does for plus, undo and redo, so whoever gives the PIN sees it.
  Anything else takes zero and above and needs no more than the permission
  to sell.
- The quantity badge opens the same dialog for an item that asks for
  nothing. It starts on the quantity the item stores, as a tap would add it.
- A code scanned while the dialog is open is dropped, and its Enter confirms
  nothing (`scanner/0001`). Finito cannot hold that Enter back, so there only
  the button confirms.

## Alternatives considered

- **One switch for both.** A delivery has an open price and no quantity to
  ask for, screws the other way round.
- **A permission of its own for typing a price.** Staff who may sell may
  already take any amount on the keypad.
- **Plus asking again.** Two bags of the same load would need the price
  typed twice, and a different answer would be a different line.

## Consequences

A question slows a sale, so both switches are off until the merchant turns
them on.

## Enforced by

- `packages/core/src/modules/catalog-item/catalog-item-utils.test.ts > what the till asks for > price $unitAmount, customPrice $customPrice, customUnitQuantity $customUnitQuantity asks for $asks`
- `packages/app-shared/src/sale-question.test.ts > what the till asks for > both in one question`
- `packages/app-shared/src/sale-question.test.ts > the answer > starts on what the item stores`
- `packages/app-shared/src/sale-question.test.ts > the answer > nothing can be sold while the price or the quantity is empty`
- `packages/app-shared/src/sale-question.test.ts > the answer > a total too large to hold cannot be sold`
- `packages/app-shared/src/sale-question.test.ts > the answer > a discount takes off the amount typed without a sign, above zero`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a price typed at the sale > is what the line is sold at, and the item keeps its own`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a price typed at the sale > makes a line of its own for each price`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a price typed at the sale > is refused where the item does not ask, and missed where it has no price`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > plus and minus on a line > plus repeats the price typed for it`
- `apps/web-app/e2e/sale-units.spec.ts > a tap adds the item's quantity or asks for one`
- `apps/web-app/e2e/sale-units.spec.ts > the till asks for the price, alone or with the quantity`
- `packages/app-shared/src/cart-lines.test.ts > the discount a batch adds leaves its goods out`
- `apps/web-app/e2e/access-gates.spec.ts > tapping a discount on the bill asks a Basic device for the PIN`
- `apps/web-app/e2e/sale-units.spec.ts > a discount with a custom price is typed without a sign`
