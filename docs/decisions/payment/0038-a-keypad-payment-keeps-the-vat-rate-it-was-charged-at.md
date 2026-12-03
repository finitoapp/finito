# 0038 A keypad payment keeps the VAT rate it was charged at

Status: accepted
Date: 2026-12-03

## Context

A payment charged from the keypad has no bill and no lines. Its VAT rate was
the account's keypad rate (`appSettings.keypadTaxRateId`), read whenever
something needed it: `qerko/0014` reads it when Qerko asks for the receipt,
and rejected freezing it with the payment because nothing would read the
frozen rate.

A tax document reads it. A document issued for a payment must state the rate
the sale was charged at, also after the merchant moves the keypad's rate,
and an account may have no keypad rate set at all.

## Decision

- A payment created without a bill stores the id of its rate in
  `payment.keypadTaxRateId`, written once by `createPayment`: the rate staff
  chose at the keypad, else the account's keypad rate, else none. A payment
  of a bill stores none. The id is enough, since a rate's percentage never
  changes once the rate exists.
- On an account that asks for VAT rates (`catalog/0016`) with no keypad rate
  set, the keypad asks for the sale's rate when staff presses Charge, before
  the tip screen. A dismissed question charges nothing. The answer is kept
  for that one sale and written to no setting, so a cashier never changes an
  account setting.
- Qerko's receipt keeps reading the setting (`qerko/0014`).
- A tip never asks for a rate and carries none.

## Alternatives considered

- **Asking where the payment row is written.** With tips on, that is after
  the tip screen, which is turned to the guest.
- **Writing the chosen rate to the keypad setting.** A cashier would change
  what every later sale and every Qerko receipt reads.
- **Storing the percentage.** An `item` row freezes a rate by its id for the
  same reason: the id never points at another percentage.

## Consequences

- A keypad payment made before this decision reads no rate.
- A payment reached through a reloaded tip screen keeps only the account's
  keypad rate, since the answer given at the keypad lives in memory.
- Every payment without a bill stores a rate this way, also one the CLI or
  the demo creates, which reads the account's keypad rate.
- An account with no active rate cannot answer the keypad's question and
  charges nothing from the keypad until it has one or sets a keypad rate.
- On an account that asks, Qerko's receipt of a keypad payment may lack the
  rate the payment keeps. The tax document states it.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the rate it was charged at after the keypad's rate moves`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the rate staff chose at the keypad where none is set, and none where neither is`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no keypad rate on a payment of a bill`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
