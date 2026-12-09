# 0005 A document lists what its payment paid, and waits when the lines do not add up

Status: accepted
Date: 2026-12-03

## Context

A tax document states the scope and subject of the supply (ZDPH § 29
odst. 1 písm. f)) and the rate of each item (písm. k)), and whoever issues a
document that states VAT owes that VAT (§ 108 odst. 4 písm. g)). The
documents of one bill must therefore add up to the bill and never above it.

A payment freezes its bill: `createPayment` writes the bill's lines as
`paymentLine` rows, each goods line with its share of the discount
(`catalog/0003`). A bill can have several payments, and a payment charges
what the bill still owes (`payment/0028`), so a rest payment freezes lines
an earlier payment already paid.

No rule says how to split a part payment of a bill with several rates. A
split in proportion to the bill's rates is defensible (§ 36 odst. 9 does it
for a combined price), and Qerko's receipt does it (`qerko/0014`).

## Decision

- A document of a bill's payment lists the payment's frozen lines, less the
  lines the bill's other documents list. Lines are matched by their `item`
  id, and the quantity, the amount and the discount are subtracted: three
  croissants less a documented two leave one, at the line's amount less the
  amount already documented (`linesBillPaymentPaid`).
- The bill's tip lines are kept apart from the goods. They carry no rate
  and still count towards what the payment paid.
- The document is issued only when what is left adds up: no goods line
  below zero, and the goods net of their discounts plus the tip lines equal
  the payment's goods (`paidLinesAddUpTo`). Otherwise it waits for named
  items.

  | Payment | Lines |
  |---|---|
  | the bill's only payment, for all of it | every frozen line |
  | the rest after an earlier documented payment | the frozen lines the earlier document does not list |
  | anything that does not add up | none, the document waits |
  | from the keypad | the sale's one line, under the name and at the rate its item kept (`payment/0038`), or "Zboží a služby" with no rate when the sale kept no item |

- On a VAT payer's document each line is split at its frozen rate on its
  amount net of its discount (`splitInclusiveAmount`): the base is rounded
  to haléře and the VAT is the rest. The recap sums the lines of each rate.
  A line at the zero rate says "osvobozeno od DPH" and has a recap row with
  its total alone (§ 29 odst. 2 písm. a)).
- A VAT payer's goods line without a rate keeps the document waiting, and
  the wait names the line. `catalog/0016` keeps new sales from producing
  one, but a bill opened before documents were on, an older app on another
  device and the CLI still can.
- A non-payer's document states no rate, so a line without one does not
  hold it.

## Alternatives considered

- **Prorating the bill's recap to the payment's goods**, as Qerko's receipt
  does. Rejected by the product owner on 2026-11-22: a document names its
  items.

## Consequences

- A rest payment never states VAT on money an earlier, undocumented payment
  took: its lines do not add up, so it waits.
- A second payment of a bill another document already covers gets no
  document. Its money is above the bill, which already reads overpaid.
- A payment of part of a bill waits with no way out in this change. Staff
  charges chosen items by splitting the bill, whose payment then covers it
  whole. `part-payment-names-its-items` lets staff name what a part payment
  paid, and until then the merchant issues that document outside the app
  (`tax-document/0009`).
- The one line "Zboží a služby" of a keypad sale that kept no item is on
  the tax adviser's list.
- Since `tax-document/0012` a line without a rate takes the rate staff gave
  on the payment detail, and the document splits it at that rate.
- Since `tax-document/0019` staff names what a payment of part of a bill
  paid on the payment detail, the items named for a payment whose document
  is still to come count as paid by it, and the rest of a line another
  payment paid by amount is a part of that line.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a payment of the whole bill paid every frozen line`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > the rest after an added item paid that item alone`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a third croissant after two were documented is one croissant`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > the rest after money that has no document does not add up`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a second payment of a bill already documented paid nothing that is left`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a discount added between two payments leaves lines that do not add up`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a discounted line keeps its share of the discount`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a tip line is kept apart from the goods and still counts towards what the payment paid`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > linesBillPaymentPaid > a tip line an earlier document holds is not paid twice`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > lineKeypadPaymentPaid > is one line of goods and services without a rate`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > splits 155 Kč into a recap row per rate`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > splits a discounted line on what is left after its discount`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > rounds the base and leaves the rest as the VAT`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > keeps a line at the zero rate on a recap row of its own with no VAT`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > waits for the rate of a line that has none and names the line`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > waits for named items when the lines do not add up to the payment's goods`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > lists a keypad sale without an item as one line at the rate staff gave`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a non-payer > is issued above 10 000 Kč and for a line without a rate`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a rest payment whose earlier payment gets its document later is issued by the rest's owner alone`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a VAT payer's line without a rate or goods above 10 000 Kč`
