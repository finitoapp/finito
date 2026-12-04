# 0001 A settled payment gets a document, and settled means paid and covered

Status: accepted
Date: 2026-12-03

## Context

A VAT payer owes a tax document for a supply to a business or a legal
entity (ZDPH § 28 odst. 1 písm. a)), within 15 days (§ 28 odst. 8), and any
seller owes a consumer a receipt on request (ZOS § 16 odst. 1). The till
cannot tell who is paying, so a document for every sale is the one rule that
never misses a guest who needs one.

Whoever issues a document that states VAT owes that VAT (§ 108 odst. 4
písm. g)). A document must therefore state VAT only on money that came, and
a non-payer's document must state none.

A payment reads Paid as soon as one active claim exists, whatever the claim
brought, and Canceled outranks a claim until staff confirms the payment
paid (`docs/bill-payment-states.md`). Paid alone is not enough: a transfer
of 300 Kč claimed for a payment of 1 200 Kč reads Paid.

## Decision

- While documents are on (`business-identity/0002`), every CZK payment
  settled at or after the documents moment gets one document, issued by a
  background job without any staff action. A payment settled before that
  moment gets none, and switching documents on never reaches back.
- A payment is **settled** when it reads Paid and its claims bring at least
  its goods, which are its `amount` less its `tipAmount`. Each claimed
  transaction counts once, and the tip is taken off the money once, as bill
  coverage does. The **settlement** is the claim that first covers the
  goods, in the order of `claimedAt`, and its moment is that claim's, or
  `confirmedPaidAt` when staff confirmed a canceled payment later
  (`derivePaymentSettlement`).

  | Payment | Document |
  |---|---|
  | pending, expired, canceled without money | none |
  | canceled, money claimed | none while it reads Canceled, one once staff confirms it paid |
  | paid, claims below its goods | none, the payment detail says it brought less than it asked |
  | paid, claims cover its goods | one, issued for that settlement |
  | already documented, more money claimed | the document stays, the money gets none, and the payment detail says how much arrived without one |

- A VAT payer's document is a "Zjednodušený daňový doklad" (§ 30, § 30a). A
  non-payer's is a "Doklad o zaplacení" that says "Neplátce DPH" and holds no
  rate, no base and no VAT.
- A document is issued only while the account issues documents: documents
  are on and the identity is complete (`issuesDocuments`). While a value of
  the identity is missing the payment's document waits and is issued once
  the value is back.
- A demo account runs no background jobs (`demo-data/0001`) and has no
  documents.

## Alternatives considered

- **A document as soon as the payment reads Paid.** It would state VAT on
  money that never came.
- **A document when the payment is created.** A canceled payment would use a
  number and state a supply nobody paid for.
- **Documents for payments settled before the switch.** The identity they
  would print was not entered yet, and the merchant decided from a moment.

## Consequences

- A payment that brought less than it asked has no document until more
  money is claimed for it.
- Money that arrives after a document has none. A document for it is left
  for a follow-up.
- A refund changes no document and issues none (`tax-document/0009`).
- Issuing never blocks checkout: the document comes after the payment is
  settled, from a job.
- Since `tax-document/0019` a paid payment whose money brought less than
  its goods gets a document for what it brought once staff names what it
  paid, and a payment is judged by the moment it first read Paid, so one
  first claimed before the documents moment gets none, also when a later
  claim settles it.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a payment without money is not paid`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a canceled payment is not paid, with money or without`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a canceled payment staff confirmed paid is settled when it was confirmed`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > money below the goods brings less than the payment asked`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > the claim that first covers the goods settles the payment`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > the tip is taken off the money once`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > one transaction claimed twice counts once`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > moneyOutsideDocuments > sums the money no document covers, whenever it was claimed`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > a settled payment's document is due from the device that recorded its settlement`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > there is none while documents are off, before they were on, in another currency and without money`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > money below the goods since documents are on says the payment brought less`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > says how much money arrived after the document`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a non-payer > is a receipt with no rate, no recap and no DIČ`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > issues a document at once for cash on the till, with the till's series number`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a payment settled before the documents moment`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none while documents are switched off, and keeps what was issued`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none while the experimental feature is off or the account is in EUR`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > waits while another device's edit left the IČO empty, and issues once it is back`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues once staff confirms a canceled payment that money arrived for`
- `packages/core/src/demo-data/demo-data-generator.test.ts > generateDemoData > leaves documents switched off and issues none`
