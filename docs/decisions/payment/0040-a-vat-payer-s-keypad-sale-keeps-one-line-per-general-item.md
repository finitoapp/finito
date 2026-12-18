# 0040 A VAT payer's keypad sale keeps one line per general item

Status: superseded by payment/0041
Date: 2026-12-16

## Context

payment/0038 kept a VAT payer's keypad sale as one sold item: staff chose
one general item when pressing Charge, and the whole sale went on the
document at its rate. A café that sells a meal and a beer in one go had to
charge them through a bill or as two sales, since one keypad sale had one
rate. A cash register solves this with department keys: an amount, then the
key of what it was.

The document, its print, refunds (refund/0015), closings, the accountant
export and EET already handle a payment with several frozen lines at
different rates. Only the keypad and `createPayment` kept one.

## Decision

What payment/0038 decided still holds, except that a keypad sale is no
longer one item: what a general item is and where its names are kept
(`taxRate.generalItemNames`, defaults and their Czech names, a comma before
a digit), that only an account that asks for VAT rates (`catalog/0016`)
keeps items, that a payment of a bill or of another account keeps none, that
an answer is kept for one sale and written to no setting, that Qerko's
receipt reads the setting, and that a tip carries no rate.

- In Finito, on an account that asks, the keypad builds a sale of lines, one
  per general item. Staff types an amount and taps a general item's key
  under the keypad: the amount becomes that general item's line. The same
  general item tapped again adds to its line. Two general items of one rate
  ("Jídlo" and "Nealkoholické nápoje" at 12 %) are two lines.
- Charge pays the lines' total. An amount typed and not yet given a key asks
  the payment/0038 question ("Druh zboží") first and becomes a line; a
  dismissed question charges nothing. With no lines and nothing typed,
  Charge is off. The lines can be seen and deleted in a sheet before Charge.
- `createPayment` takes the lines (`keypadLines`) and writes one `item` and
  one `paymentLine` without a bill per line, in the payment's own batch. The
  lines are distinct and add up to the payment's goods without its tip;
  lines that do not are a caller's bug and throw.
- An account that does not ask keeps one amount and no lines. Payky keeps
  the payment/0038 question and sells its answer as one line of the goods.
- General items are edited on a screen of their own (Settings › VAT rates ›
  General items): per rate, in the keypad's order, added, renamed, moved to
  another rate, reordered and deleted. The account's last general item
  cannot be deleted. Moving one writes both rates in one batch. Editing a
  rate never set writes its defaults as Czech text, so they stop following
  the app's language from then on.

## Alternatives considered

- **One line per rate.** A document has to say what was sold; "Jídlo" and
  "Nealkoholické nápoje" at 12 % are two things on it.
- **An amount field per rate (variant B).** Staff thinks in what was sold,
  not in percentages, and a field per rate does not fit a terminal's
  keypad screen.
- **Splitting the total at Charge (variant C).** Staff would type the total
  and then split it in a second step, which costs more taps than a key per
  amount and makes a mistake in the split easy.

## Consequences

- A payment detail lists a keypad sale's lines in a card titled "Prodáno",
  the one-line sales of payment/0038 included.
- A tip screen reloaded with its lines lost charges no lines: the document
  waits for the rate staff gives (tax-document/0012), as payment/0038 said.
- A line of a keypad sale is refunded as an item on its own
  (refund/0015).
- A merchant who edits the general items in another language than Czech
  sees the defaults in Czech from then on.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps the name and rate of the general item it was sold as, whatever the keypad's rate`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a keypad payment sold as no general item`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no item for a keypad payment of an account that does not ask for VAT rates`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps no general item on a payment of a bill`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > keeps one item and line per keypad line`
- `packages/core/src/modules/payment/payment-actions.test.ts > keypad payment's VAT rate > throws on keypad lines that do not add up to the goods`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what the document lists > a keypad sale of three lines gets a document line each and a recap per rate`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > refunds one line of a keypad sale on its corrective document`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > offeredGeneralItems > offers a general item only while the account has an active rate of its percentage`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > offeredGeneralItems > offers the names typed for a rate in place of its defaults, lowest rate first, and none for a blank or archived one`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > editableGeneralItems > resolves the defaults of a rate never set and keeps typed names in order`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > editableGeneralItems > skips archived rates`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > joinGeneralItemNames > joins the names as the rate keeps them, a comma before a digit kept in its name`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > joinGeneralItemNames > refuses a name that would not read back as typed`
- `packages/core/src/modules/tax-rate/tax-rate-actions.test.ts > tax rate actions > keeps the general item names typed for a rate`
- `packages/core/src/modules/tax-rate/tax-rate-actions.test.ts > tax rate actions > writes the general item names of several rates in one batch`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > adds to the line of the same general item, else appends one`
- `apps/native-app/src/features/terminal-home/keypad-sale-lines.test.ts > keypad sale lines > totals each rate, lowest first, and skips an unknown rate`
- `apps/native-app/src/features/settings/tax-rates/general-items-edit.test.ts > adding writes the rate's names with the new one last`
- `apps/native-app/src/features/settings/tax-rates/general-items-edit.test.ts > renaming keeps the place, and writing a rate on its defaults writes them`
- `apps/native-app/src/features/settings/tax-rates/general-items-edit.test.ts > moving to another rate writes both`
- `apps/native-app/src/features/settings/tax-rates/general-items-edit.test.ts > deleting writes the rate without it, down to none`
- `apps/native-app/src/features/settings/tax-rates/general-items-edit.test.ts > a name the rate could not keep is refused`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a VAT payer's line without a rate or goods above 10 000 Kč`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
