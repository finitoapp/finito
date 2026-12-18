# 0021 A line's total is rounded once over its whole quantity

Status: accepted
Date: 2026-12-16

## Context

A bill is a ledger of adds and removes that fold into lines. Rounding each
add on its own sells 0.125 kg at 9,00 Kč twice for 2,26 Kč, where 0.25 kg
costs 2,25 Kč. Quantities added as floating-point numbers leave
0.30000000000000004 m of a metre after 0.7 m is taken off, and a line nobody
sold when 0.3 is taken off 0.1 + 0.2.

## Decision

- Adds of the same catalog item sold as the same `item`, with its price, VAT
  rate and unit, are one line.
- A line's total is its price times its whole quantity, rounded half away
  from zero, once. Each line is rounded on its own, and the bill adds up the
  rounded lines.
- What is written keeps that true: a new ledger entry carries the rounded
  price of the new quantity less what the line already holds, so the stored
  amounts still add up to the bill and SQL can sum them.
- The core therefore prices every change. A removal and a split take a
  quantity and no amount, the CLI's `bills remove-item` included, which
  narrows `catalog/0002`.
- Quantities are added and compared in thousandths (`roundQuantity`), in the
  fold and in its SQL twin alike.

## Alternatives considered

- **Rounding each entry.** The bill would differ from the price times the
  quantity printed on the same row of the document.
- **Rounding the bill as a whole.** The lines of a document would not add up
  to its total.

## Consequences

Two devices that add to one line offline each write the difference against
what they saw, so the merged line can be one minor unit off until the next
change of it, which writes the difference again.

## Enforced by

- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a line's total > is rounded once over the whole quantity, however it got there`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a line's total > joins two weighings of one item`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a line's total > is rounded for each item on its own`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a line's total > rounds a discount away from zero as it does goods`
- `packages/core/src/modules/bill/bill-unit-sale.test.ts > a line's total > is rounded again on both bills of a split`
- `packages/core/src/modules/bill-line/bill-line-utils.test.ts > bill line summaries > keeps quantities exact and drops a line that comes to zero`
- `packages/core/src/modules/refund/refund-utils.test.ts > calculateRefundLineAmount > gives back part of a weight and leaves the exact rest`
