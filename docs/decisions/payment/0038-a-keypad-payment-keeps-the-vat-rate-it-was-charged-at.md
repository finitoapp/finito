# 0038 A keypad payment keeps the VAT rate it was charged at

Status: superseded by payment/0040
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
  it once, in the payment's own batch: an `item` row for the payment's goods
  with the name of the general item staff chose and the id of its rate, and
  one `paymentLine` without a bill that points at it. A payment sold as no
  general item keeps no item. The payment row holds
  no rate, and a payment of a bill gets no such item. The id is enough,
  since a rate's percentage never changes once the rate exists.
- A general item is a name a document can list, sold at one of the account's
  rates. The merchant names what each rate sells under VAT rates, and the
  rate keeps the names as typed, separated by commas
  (`taxRate.generalItemNames`). A comma before a digit belongs to the name,
  as in "Limonáda 0,5 l". A rate never set sells the defaults of its
  percentage while it is the first active rate of that percentage: "Jídlo"
  and "Nealkoholické nápoje" at 12 %, "Alkoholické nápoje" at 21 %,
  constants of the code. A rate set to no name sells none, and neither does
  an archived rate. A default keeps the Czech name, as its document does,
  and the keypad names it in the app's language. A name the merchant set
  reads as typed.
- A keypad payment of any other account keeps no item and no line.
- On an account that asks, the keypad asks what was sold when staff presses
  Charge, before the tip screen, also with a keypad rate set: a rate names
  nothing a document can list. A dismissed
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
- **The account's VAT rates as the choice, under the name "Zboží a
  služby".** A document has to say what was sold, and a cashier knows that
  better than its percentage.
- **A table of general items, or one list in the account's settings.** The
  names on the rate cannot point at a rate that is gone, two devices that
  edit two rates lose neither write, and the question reads the rates
  anyway.
- **A JSON list of names on the rate.** The merchant types one line of
  text, and a line kept as typed comes back as typed.
- **Storing the percentage.** An `item` row freezes a rate by its id for the
  same reason: the id never points at another percentage.

## Consequences

- A keypad payment made before this decision, or while the account did not
  ask, keeps no item. A document that needs its rate waits for the rate
  staff gives (`tax-document/0012`).
- A payment reached through a reloaded tip screen keeps no item, since the
  answer given at the keypad lives in memory. So does one the CLI or the
  demo creates. Its document waits for the rate staff gives.
- A payment line without a bill exists for the first time, and staff can
  refund it as an item (`refund/0015`).
- An account whose rates sell no general item charges nothing from the
  keypad until the merchant names one.
- The defaults' percentages are the ones zákon č. 180/2026 Sb. sets from
  2027-01-01. Until then a non-alcoholic drink is served at 21 %, so a
  merchant moves "Nealkoholické nápoje" to that rate.
- The question lists the names from the lowest rate up, then as typed.
- On an account that asks, Qerko's receipt of a keypad payment may lack the
  rate the sale's item keeps. The tax document states it.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the name and rate of the general item it was sold as, whatever the keypad's rate`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a keypad payment sold as no general item`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a keypad payment of an account that does not ask for VAT rates`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no general item on a payment of a bill`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > offeredGeneralItems > offers a general item only while the account has an active rate of its percentage`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > offeredGeneralItems > offers the names typed for a rate in place of its defaults, lowest rate first, and none for a blank or archived one`
- `packages/core/src/modules/tax-rate/tax-rate-actions.test.ts > tax rate actions > keeps the general item names typed for a rate`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a VAT payer's line without a rate or goods above 10 000 Kč`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
