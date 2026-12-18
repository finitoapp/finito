# 0014 An offer takes from the catalog only pieces at a fixed price

Status: accepted
Date: 2026-12-16

## Context

An offer line holds a name and a price and nothing else, copied once from
the catalog (`offer/0012`). An item can now be priced per kilogram or have
its price set at the sale (`catalog/0018`, `catalog/0019`).

## Decision

An item sold in another unit than pieces, one with Custom price on and one
without a price are left out of the catalog panel and the suggestions, and a
whole category is added without them, as discounts already are
(`isOfferable`). Typing such a line by hand stays possible.

## Alternatives considered

- **Copying the price without its unit.** A guest would read 390,00 Kč for
  gravel and not know of how much.

## Consequences

Showing a unit to guests needs a unit on the offer line and on the business
site first.

## Enforced by

- `apps/native-app/src/features/offers/catalog-sections.test.ts > items an offer leaves out > a whole category adds only pieces at a fixed price`
- `apps/native-app/src/features/offers/catalog-sections.test.ts > items an offer leaves out > typing their name suggests none of them`
