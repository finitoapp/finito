# 0022 The till asks for the name when the item says so

Status: accepted
Date: 2026-12-28

## Context

A business that works to order writes the job down on its own paper, such as
a job sheet, and its receipt points to it: "Oprava motorového vozidla dle
zakázkového listu č. 2026-0123". The name of a sold item was fixed, so every
job took a catalog item of its own.

## Decision

- A third switch on the catalog item, Custom name (`customName`), beside the
  two of `catalog/0019`. With it on, a tap, a scan or the quantity badge
  opens the same dialog, which asks for the name first. The switches do not
  change one another.
- The field starts on the item's name and a space, so staff only types the
  number. An empty name cannot be sold.
- The typed name is the name of the sold `item`: the bill, the payment, its
  documents and refunds carry it, and the catalog item keeps its own. Two
  names make two lines, and plus on a line repeats its name. A document
  calls every discount "Sleva", so there its typed name does not show.
- A code scanned while the name is asked for sells nothing, and its
  characters stay in the field, as in any focused one (`scanner/0001`).
- The core takes a typed name for any item, unlike a typed price: it moves no
  money, and a refusal would only punish a switch turned off on another
  device while the dialog was open.
- An item with the switch on is no keypad tile, which adds a condition to
  `payment/0041`: a tile sells without a question.
- Every account can use it. The document keeps the line's quantity, price and
  rate, so a VAT payer's states what it did before.
- Where staff picks between sold lines, a name wraps instead of being cut,
  since names that differ at the end would look the same.

## Alternatives considered

- **A field of its own for the job sheet's number**, with a text before it, a
  warning when a number repeats and a line without a quantity. It took two
  columns on the item, two on the sold item and rules to explain, for a
  sentence the merchant can write into the name.
- **Selling under a changed name on the bill's line.** The number would be
  forgotten, as nothing asks for it.

## Consequences

- Nobody is warned when the number is left out or used twice.
- Statistics keep one row per catalog item, named by the name first used most
  recently, so the row of a repair carries one job's number.
- An app that does not know the switch, and the CLI, sell the item under its
  own name.

## Enforced by

- `packages/app-shared/src/sale-question.test.ts > what the till asks for > the name alone at a fixed price, and with the other two`
- `packages/app-shared/src/sale-question.test.ts > what the till asks for > a typed quantity of an item named at the sale asks its name too`
- `packages/app-shared/src/sale-question.test.ts > the answer > sells under the item's name with what was typed after it`
- `packages/app-shared/src/sale-question.test.ts > the answer > nothing can be sold under an empty name`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a name typed at the sale > is what the line is sold as, and the item keeps its own`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a name typed at the sale > makes a line of its own for each name, and one for the same`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > plus and minus on a line > plus repeats the name typed for it`
- `packages/core/src/modules/catalog-item/keypad-tile-utils.test.ts > isKeypadTileEligible > $case: $eligible`
- `apps/web-app/e2e/sale-units.spec.ts > the till asks for the name, and each job is a line of its own`
