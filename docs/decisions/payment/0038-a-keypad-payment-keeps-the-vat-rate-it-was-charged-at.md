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
and an account may have no keypad rate set at all. Every other sale keeps
its rate on the item it sold, and a document reads a rate from there.

## Decision

- On an account that asks for VAT rates (`catalog/0016`), a payment created
  without a bill keeps what it sold as one sold item. `createPayment` writes
  it once, in the payment's own batch: an `item` row named "Zboží a služby"
  for the payment's goods with the id of its rate, and one `paymentLine`
  without a bill that points at it. The rate is the one staff chose at the
  keypad, else the account's keypad rate, else none. The payment row holds
  no rate, and a payment of a bill gets no such item. The id is enough,
  since a rate's percentage never changes once the rate exists.
- A keypad payment of any other account keeps no item and no line.
- On an account that asks with no keypad rate set, the keypad asks for the
  sale's rate when staff presses Charge, before the tip screen. A dismissed
  question charges nothing. The answer is kept for that one sale and written
  to no setting, so a cashier never changes an account setting.
- Qerko's receipt keeps reading the setting (`qerko/0014`).
- A tip never asks for a rate and carries none: the item is the payment's
  goods without its tip.

## Alternatives considered

- **A column for the rate on the payment row.** A document would read a rate
  from two places: the payment for a keypad sale and the item for every
  other sale.
- **Asking where the payment row is written.** With tips on, that is after
  the tip screen, which is turned to the guest.
- **Writing the chosen rate to the keypad setting.** A cashier would change
  what every later sale and every Qerko receipt reads.
- **Storing the percentage.** An `item` row freezes a rate by its id for the
  same reason: the id never points at another percentage.

## Consequences

- A keypad payment made before this decision, or while the account did not
  ask, keeps no item. A document that needs its rate waits for the rate
  staff gives (`tax-document/0012`).
- A payment reached through a reloaded tip screen keeps only the account's
  keypad rate, since the answer given at the keypad lives in memory.
- On an account that asks, every payment without a bill keeps its item this
  way, also one the CLI or the demo creates, which reads the account's
  keypad rate.
- A payment line without a bill exists for the first time. The refund screen
  still offers items only for a payment of a bill, so a keypad sale is
  refunded by amount.
- An account with no active rate cannot answer the keypad's question and
  charges nothing from the keypad until it has one or sets a keypad rate.
- On an account that asks, Qerko's receipt of a keypad payment may lack the
  rate the sale's item keeps. The tax document states it.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the rate it was charged at after the keypad's rate moves`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the rate staff chose at the keypad where none is set, and none where neither is`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a keypad payment of an account that does not ask for VAT rates`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no keypad rate on a payment of a bill`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a VAT payer's line without a rate or goods above 10 000 Kč`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
