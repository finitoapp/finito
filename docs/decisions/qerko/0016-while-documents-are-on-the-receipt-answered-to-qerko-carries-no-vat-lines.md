# 0016 While documents are on, the receipt answered to Qerko carries no VAT lines

Status: accepted
Date: 2026-12-03

## Context

Qerko draws the receipt `paymentProcessed` answers as the customer's PDF:
the items, and a VAT table when `taxInfo` has rows. It draws no table when
`taxInfo` is empty (`qerko/0014`). Until now a VAT payer's receipt carried
the VAT of the payment's goods, prorated from the bill's recap for a payment
of part of a bill, and a non-payer's one 0 % row.

An account whose documents are on issues its own document for every settled
payment, a payment paid in Qerko included (`tax-document/0001`). Whoever
issues a document that states VAT owes that VAT (ZDPH § 108 odst. 4
písm. g)), so two documents stating VAT for one supply state it twice.
Qerko's PDF has no number of the merchant's series (§ 29 odst. 1 písm. e)),
the merchant does not keep it (§ 35), and no corrective document can refer
to it (§ 45).

A rest payment makes it worse. Qerko's receipt prorates the whole bill's
recap to the payment, while the merchant's document lists what that payment
paid (`tax-document/0005`). On a bill that also holds one of the merchant's
documents the two would state more VAT than the bill owes.

## Decision

- While documents are on (`documentsAreOn`: a Czech account in CZK with the
  feature shown and the documents switch on, `business-identity/0002`), the
  receipt answered to Qerko carries an empty `taxInfo`, for a VAT payer and
  for a non-payer, for a payment of a whole bill, of part of it and from the
  keypad. Its items are unchanged.
- The merchant's document is then the one tax document of a Qerko payment.
  It names its payment method as "Qerko".
- The rule follows the switch, not a complete identity. A document that
  waits for a value of the identity is still issued once the value is back,
  so it must never meet a VAT table Qerko already drew.
- On an account whose documents are off, the receipt stays as `qerko/0014`
  decided.

This narrows `qerko/0014`, whose `taxInfo` rules now hold only while
documents are off. Everything else in it stands: the bill Qerko is offered,
the receipt's items and their order.

The product owner confirmed this on 2026-12-03.

## Alternatives considered

- **No document of ours for a Qerko payment, Qerko's PDF serves.** That PDF
  has no number of the merchant's series, the merchant does not keep it, and
  no corrective document can refer to it.
- **Both state VAT.** Two documents state VAT for one supply.
- **Leaving Qerko payments out and keeping Qerko's VAT table.** Tried in the
  cut of 2026-12-03. Qerko prorates the whole bill's recap for a rest
  payment, so beside one of the merchant's documents on the same bill the
  two would state more VAT than the bill owes.
- **Following `issuesDocuments`, the switch and a complete identity.** While
  another device's edit leaves the identity incomplete, Qerko would draw a
  VAT table for a payment whose document is issued later.

## Consequences

- A Qerko guest's PDF from Qerko is a payment confirmation without VAT. The
  tax adviser is asked whether that is acceptable beside the merchant's
  document (`tax-documents-leave-experimental`).
- A Qerko payment's document can wait with no way out in this change: a
  payment of part of a bill, as Qerko's own split of a bill makes, and a VAT
  payer's payment above 10 000 Kč. The guest then holds no statement of VAT
  until the merchant issues the document outside the app, as the payment
  detail says (`tax-document/0009`).
- Since `tax-document/0016` a payment above 10 000 Kč waits only for its
  buyer, which staff gives on the payment detail, or for the choice to
  issue without one.
- Qerko keeps the receipt it was answered, so the receipt follows the
  switch as it stood when Qerko asked for it, not as it stands when the
  payment is settled.
- The keypad rate Qerko's receipt reads (`qerko/0014`) no longer matters
  while documents are on. The document states the rate the payment kept
  (`payment/0038`).

## Enforced by

- `packages/core/src/modules/payment/payment-qerko-payment-utils.test.ts > createQerkoReceipt > lists the items and no VAT lines while documents are on, for a payer and a non-payer`
- `packages/core/src/modules/payment/payment-qerko-payment-actions.test.ts > processQerkoPayment > answers the items and no VAT lines while documents are on, for a payment of part of its bill`
- `packages/core/src/modules/payment/payment-qerko-payment-actions.test.ts > processQerkoPayment > answers a discounted bill's VAT from the net lines its payment froze, no rate below zero`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > a payment paid in Qerko gets the merchant's document`
