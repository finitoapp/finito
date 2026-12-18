# 0017 A line in another unit than pieces goes to Qerko as one, with its quantity in the name

Status: accepted
Date: 2026-12-16

## Context

`qerko/0014` sends a whole quantity as it is and any other as one with the
quantity in the name, `Sýr (0,35)`. Every item was then sold by the piece, so
a whole quantity was a number of pieces. An item can now be sold by weight,
length, area, volume or time, and Qerko has no field for a unit: 25 kg of
cement would reach the customer as 25 pieces at 160,00 Kč.

## Decision

Only a whole number of pieces goes as Qerko's quantity. A line in any other
unit goes as quantity `1` at its line's total, with the quantity and the
unit's Czech name in its own: `Cement (25 kg)`, `Sýr (0,35 kg)`,
`Servis (1 hod)`. The bill and the receipt name it alike.

This narrows `qerko/0014`, which keeps holding for everything else.

## Alternatives considered

- **The unit in the name and the quantity as Qerko's.** Qerko prices every
  item at its line's total, so `25× Cement (kg)` at 160,00 Kč reads as the
  price of one of the 25.

## Consequences

Qerko counts a weighed line as one item, as the till's own count does.

## Enforced by

- `packages/core/src/modules/payment/payment-qerko-payment-utils.test.ts > createQerkoBill > a line in another unit than pieces goes as one, its quantity whole or not`
