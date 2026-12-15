# 0039 Payment numbers run from 1 each day per device code, and the code is in the specific symbol

Status: accepted
Date: 2026-12-15

## Context

A payment's number gives the symbols a payer quotes on a bank transfer: the
variable symbol is its serial, the specific symbol its date
(`payment-symbol-utils.ts`), and an incoming transfer pays the payment whose
symbols and amount it carries (`docs/payment-sync.md`).

Payment numbers came from `paymentLastNumber`, a last-write-wins singleton
of the account. Two devices numbering offline gave one number, hence one
variable and specific symbol, twice, and a transfer could pay the wrong
payment. Two tabs of one device could too, since nothing held the read and
the write together.

`paymentNumberSeries` stored a prefix, digits and a year format, but
nothing rendered them; only its day or month reset had an effect.

Every device now has a numbering code (device/0001). Removing an account
from a device and adding it again leaves its app database empty until it
syncs.

## Decision

- A payment's serial runs from 1 each day under the numbering code of the
  device that creates it: one above the larger of the largest serial of
  that code and day among the synced `paymentNumber` rows, deleted ones
  included, and the last serial this device kept for the account, code and
  day in its device database (`withNextPaymentNumber`). The serial is kept
  there before the payment is written. The device takes its code at its
  first payment. `paymentNumber.codeIndex` keeps the code.
- The serial is taken and the payment written under one
  `lockManager.request` per account (`withNextPaymentNumber`), so two tabs
  of one device never take one serial. `createPayment` needs a lock manager.
- A payment without a device numbers in a series of its own, with no code,
  from the synced rows alone, and so does every payment the CLI creates,
  even one that records a device (`codelessPaymentNumbering`). The CLI's
  own replica and in-process lock coordinate with no real device: numbering
  under the device's code, it could give the device's next number the same
  day as the device does, or give the device a code while the device,
  offline, takes another. The payment still records the device it names.
- There is no format setting: `paymentNumberSeries` and `paymentLastNumber`
  go, with the payment numbers screen of both apps, its CLI command and its
  help guide.
- Staff reads a payment's number as the day it was numbered, the code and
  the serial, `261215-A-17` (`formatPaymentNumber`): the serial restarts
  each day, so `A-17` alone would repeat daily. A payment without a code
  drops the code, a row from before numbers carried a date shows its
  serial alone. The accountant's export writes it so, and a
  closing entry freezes it so (`formattedPaymentNumber`, added beside the
  bare serial as closing/0005 lets content grow); an entry frozen before
  codes keeps its bare serial.
- The variable symbol stays the serial, short enough to type. The specific
  symbol is the date as `YYMMDD` followed by the code's index on four
  digits, `2612150002` for B on 2026-12-15, through the last code
  (device/0001); without a code it is the date alone
  (`createSpecificSymbol`). Six or ten digits: no specific symbol reads as
  two. The constant symbol stays empty. Existing symbols match as written.
- The card terminal's invoice number and Qerko's reference id keep the
  serial: they are references per terminal, not identifiers.

## Alternatives considered

- **The code in the variable symbol.** A longer number the payer types
  by hand, while the specific symbol has free digits.
- **The code in the constant symbol.** Not carried by the bank QR or
  `paymentIban`, and payer apps drop it more often.
- **The code's index on two digits, four from the hundredth code.** Saves
  two digits for small accounts, but gives one field two formats.
- **The synced serials alone**, without one kept on the device. A device
  whose app database was emptied before it synced would number from 1 again
  that day and repeat both bank symbols.
- **Keeping the series' day or month reset.** The specific symbol holds the
  date, so a serial per day costs matching nothing; a merchant who set a
  monthly reset gets a daily one.

## Consequences

- An identity of a payment is its code, date and serial, which is its
  variable and specific symbol.
- A failed payment write can leave a gap in the day's serials.
- The kept serial survives removing the account for as long as the
  installation keeps its device database.
- Payments from before codes keep their six-digit specific symbol and
  still match, since matching compares the symbols as written.
- Two devices that took one code (device/0001) can give one number until
  one takes a new code.
- Every screen that names a payment by its number reads it as
  `formatPaymentNumber` gives it, the day and the code before the serial.

## Enforced by

- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > payment numbers > a serial runs from 1 each day under the device's code`
- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > payment numbers > a payment without a device numbers in a series of its own`
- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > payment numbers > two takers at once on one device take two serials`
- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > payment numbers > a device whose app database was emptied continues its daily serial`
- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > payment numbers > a higher synced serial advances the device's daily counter`
- `packages/core/src/modules/payment-number/payment-number-actions.test.ts > formatPaymentNumber > reads as the day, the code and the serial, each part only when there is one`
- `packages/core/src/modules/payment/payment-symbol-utils.test.ts > createSpecificSymbol > is the date as YYMMDD and the code's index on four digits`
- `packages/core/src/modules/payment/payment-symbol-utils.test.ts > createSpecificSymbol > keeps the same width through the last code`
- `packages/core/src/modules/payment/payment-symbol-utils.test.ts > createSpecificSymbol > is the date alone for a payment numbered under no code`
- `packages/core/src/modules/payment/payment-preparation-actions.test.ts > payment preparation actions > two devices on one day give the bank the same serial and their own specific symbols`
- `packages/core/src/modules/payment/payment-preparation-actions.test.ts > payment preparation actions > prepares payment method details lazily for an existing payment`
- `packages/core/src/modules/payment/payment-preparation-actions.test.ts > payment preparation actions > a run that numbers under no code records the payment's device and gives it no code`
- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.test.ts > reconciliation claim actions > a transfer pays the payment of the device whose code its specific symbol carries`
- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.test.ts > reconciliation claim actions > automatically reconciles an IBAN account transaction by variable symbol and amount`
- `packages/core/src/modules/closing/closing-export-actions.test.ts > loadAccountantExport > gives the five files of the closings, movements, documents and bitcoin of the period`
- `packages/core/src/modules/closing/closing-utils.test.ts > refundMovement > freezes the refunded payment's number as staff reads it, its device's code first`
- `packages/core/src/modules/closing/closing-csv.test.ts > formatMovementsCsv > prints a payment's number as its entry froze it, with its device's code, and an older entry's bare serial`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment numbers through createPayment > two tabs of one device creating payments at once take two serials (payment/0039)`
- `packages/core/src/modules/numbering-code/numbering-query-plans.test.ts > the reads that give a code and a payment serial seek an index, never walk the table`
