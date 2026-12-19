# 0016 Above 10 000 Kč a document names its buyer, or is a receipt that is not a tax document

Status: accepted
Date: 2026-12-04

## Context

A simplified tax document is allowed only up to 10 000 Kč (ZDPH § 30
odst. 1), measured on the goods total with VAT (`tax-document/0007`). Above
it a VAT payer's tax document names the buyer with its sídlo and its DIČ,
and each line's unit price without VAT (§ 29 odst. 1 písm. c), d), i)).
Such a payment waited for its buyer and the payment detail sent the
merchant outside the app (`tax-document/0009`). A tax document is owed
within 15 days (§ 28 odst. 8).

§ 28 odst. 1 písm. a) owes a tax document to a taxable person and to a
legal entity, not to a private guest, who is owed a receipt on request
(ZOS § 16). A wedding dinner of a private party is such a payment.

Only staff knows the buyer, while the guest waits. ARES holds a business's
name, sídlo and DIČ under its IČO (`business-identity/0003`). What staff
gives for a document is one input row per payment, and the device that gave
it last owns the document (`tax-document/0012`).

## Decision

- A VAT payer's settled payment whose goods total is above 10 000 Kč waits
  for its buyer. The payment detail says so, says that a tax document is due
  within 15 days of the payment, and offers two answers, each behind the
  `confirm` permission, through the press every document press of both apps
  goes through (`pressBehindPermission`):
  - the buyer: its name, its sídlo and an optional DIČ (`giveBuyer`)
  - issuing without a buyer, for a guest who is not a business
    (`issueWithoutBuyer`). Before staff chooses, the detail says that such a
    document is not a tax document. Since `tax-document/0022` it adds that
    one can be issued for a buyer afterwards, where it first said the
    document could never become one.
- The answer is the `buyer` key of the payment's input row, the buyer or
  `"none"` (`TaxDocumentInputSchema`). It is optional on read, so a row an
  older version wrote still decodes. A save keeps what another save gave,
  writes `deviceId` and `givenAt`, takes the lock of `tax-document/0004`,
  and writes nothing for a payment that has a document. The saving device
  owns the document and writes it in the same batch when nothing else holds
  it.
- A save of the buyer replaces the buyer whole with its name, its sídlo and
  its DIČ (`giveBuyer`). Every other save keeps the buyer as it reads it, a
  key of the buyer this version does not know included, as `tax-document/0012`
  keeps every key of the row.
- A save over a row this version cannot read writes nothing and answers
  that the document was started in a newer version of the app, which the
  press of both apps shows (`UnreadableDocumentInputError`,
  `documentInputRefusal`).
- A line without a rate is asked for before the buyer. The device of the
  last input issues once both are given.
- With a buyer the document is a "Daňový doklad" (`fullTaxDocument`). It
  holds what a simplified document holds, the buyer under "Odběratel:" below
  the dates, and each line's unit price without VAT on a row under the line,
  such as "bez DPH 1 280,99 za kus". That price is the unit price including
  VAT split at the line's rate and rounded to haléře
  (`unitAmountWithoutVat`). The base stays the split of the line's whole
  amount, so the two can differ by a haléř: 8 x 1 280,99 is 10 247,92 and
  the base is 10 247,93.
- Without a buyer the document is a "Doklad o zaplacení"
  (`receiptWithoutBuyer`) that says "Není daňovým dokladem" under its
  heading, in strong type. It keeps the seller with its DIČ, every line with
  its price including VAT, the total and the payment method, and states no
  rate, base or VAT. A refund of its goods asks for no correction.
- The buyer form takes an optional IČO. An entered valid IČO is looked up
  once, straight from the device, by the client of `business-identity/0003`,
  and fills the name, the sídlo on one row and the DIČ where they are still
  empty (`registeredBuyer`, `useBuyerForm`). A replaced or cleared IČO first
  empties what the lookup filled and staff left alone, and keeps what staff
  typed. Only the latest lookup's answer counts. The open form knows what it
  filled, and nothing of it is stored.
- The IČO only finds the buyer. The buyer holds the name, the sídlo and the
  DIČ, and neither the input row nor the document holds an IČO. A typed DIČ
  is kept as typed, since a buyer can be foreign. Since `tax-document/0035`
  an entered IČO is kept with the buyer and printed.
- The limit is on the goods: a tip, the rounding and money above the goods
  do not count (`tax-document/0007`). Goods of exactly 10 000,00 Kč still get
  a simplified document. A non-payer's document never waits for a buyer.

## Alternatives considered

- **Refusing to issue without a buyer.** The guest of a 25 000 Kč wedding
  dinner would get nothing.
- **A simplified tax document above the limit.** § 30 odst. 1 forbids it.
- **Printing the buyer's IČO.** The law asks for the name, the sídlo and the
  DIČ. Left for a follow-up, which `tax-document/0035` made.
- **The buyer in a column or a row of its own.** Two devices could leave one
  device's buyer under another device's id (`tax-document/0012`).
- **Storing what a lookup filled.** The open form knows it, and a stored
  note would outlive the form it describes.

## Consequences

- Until `tax-document/0022` a document issued without a buyer could not
  become a tax document, and a business guest who asked afterwards was
  served by a refund and a new charge. Since that record a "Daňový doklad"
  for a buyer can follow the receipt for the same payment and replaces it,
  and the warning before issuing without a buyer says that one can follow.
- The merchant owes the VAT of a supply documented by a receipt without a
  buyer either way and takes it from its sales records. Since
  `tax-document/0033` the receipt itself keeps each line's rate and the VAT
  recap for the records and the accountant's export, still stating none.
  This reading is ours, and `tax-documents-leave-experimental` puts it to the tax adviser
  together with the unit price rounded per unit.
- A document that waits for its buyer can still miss the 15 days. The
  payment detail says the deadline and the payment history marks the
  payment. A notification is left for a follow-up.
- A payment that waited for its buyer before this record is offered the
  form at once.
- A line's discount on a full tax document prints as on a simplified one,
  as the amount including VAT, under the unit price without VAT. Whether
  § 29 odst. 1 písm. i) wants it without VAT is a question for the tax
  adviser (`tax-documents-leave-experimental`).
- Since `tax-document/0017` a refund of goods of a receipt without a buyer
  gets a "Doklad o vrácení platby", which states no VAT, and a refund of a
  "Daňový doklad" an "Opravný daňový doklad" that names the same buyer.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > waits for its buyer above 10 000 Kč of goods`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > names the buyer staff entered on a full tax document, with each line's unit price without VAT`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > is a receipt that keeps each line's rate and the VAT recap for a guest who names no buyer, and keeps the seller's DIČ`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > waits for the rate of a line before it asks for the buyer`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > stays a simplified document for goods of exactly 10 000,00 Kč and waits for the buyer from 10 000,01 Kč`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer above 10 000 Kč > splits each line of a full tax document per unit at its own rate, beside a reduced and an exempt line`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > above 10 000 Kč takes the buyer staff saved, or the choice to issue without one, and the device that saved it owns the document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > registeredBuyer > is the name, the sídlo on one row and the DIČ the register holds`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > registeredBuyer > leaves out a sídlo the register holds only in part`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a full tax document says Daňový doklad under Doklad o zaplacení and names its buyer and each line's unit price without VAT`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a VAT payer's receipt without a buyer says it is not a tax document, keeps the seller's DIČ and states no rate, though it holds them`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a VAT payer's full tax document names its buyer below the dates and each line's unit price without VAT`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a VAT payer's receipt without a buyer keeps the seller, says it is not a tax document and states no VAT`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the business and the total of both kinds above 10 000 Kč print large, and their heading and Není daňovým dokladem strong`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a full tax document lists each line's unit price without VAT at its own rate, an exempt line included, above a recap per rate`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a discount on a full tax document prints including VAT, below the unit price without VAT`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > the device where staff saves the buyer issues the document at once, under the number the till reserved, and the till issues none`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > the device where staff chooses no buyer issues at once a receipt that keeps each line's rate for the records`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > a buyer saved after a lookup by its IČO holds the IČO, in its input and on its document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > of two devices that save a buyer at once, one device's whole input stands and that device issues`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > rates given over a buyer a newer app wrote keep what this app does not know of the buyer, and the document holds what it knows`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > a saved buyer cannot be changed once a document was issued from it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff gives the rate a line lacks > rates given over an input this app cannot read leave it as it was and issue nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > a payment that also lacks a rate is issued by the device of the last input once both are given, with what each gave`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > the till that settled the payment issues nothing when the buyer reaches it before the document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > goods of 9 800 Kč with a 500 Kč tip get a simplified document without waiting for a buyer`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > a non-payer's payment of 25 000 Kč gets a receipt without waiting for a buyer`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document above 10 000 Kč waits for its buyer and is due within 15 days, and never sends it outside the app`
- `packages/app-shared/src/payment-documents.test.ts > pressBehindPermission > acts behind the permission it is given, asking it for the press's own action`
- `packages/app-shared/src/payment-documents.test.ts > pressBehindPermission > a device without the permission does not act`
- `packages/app-shared/src/payment-documents.test.ts > documentInputRefusal > says a document started in a newer version of the app cannot be changed here, and nothing once the input was given`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > asks a document above 10 000 Kč for its buyer, says it is due within 15 days and offers to issue without one with its warning, never outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows a full tax document with its buyer and each line's unit price without VAT`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows a receipt without a buyer as not a tax document, without any rate or VAT`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > asks the register nothing without an IČO, and once per entered IČO`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > fills the name, the sídlo and the DIČ the register holds for an entered IČO, and saving issues the document with them and the IČO`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > a replaced IČO refills what staff left alone and keeps what staff typed`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > an answer for an IČO staff already replaced changes nothing, so clearing the IČO empties what the new one filled`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > a replaced IČO the register does not answer leaves empty what the first lookup filled, and says ARES could not be read`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > staff types the buyer when the register does not answer, and the document holds what staff typed`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > a filled name staff corrected is the name the document holds`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > issuing without a buyer issues a receipt that is not a tax document`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > a device without the permission saves no buyer and issues nothing`
- `apps/web-app/e2e/tax-document.spec.ts > a VAT payer's 12 400 Kč payment waits for its buyer, entered by its IČO, and its full tax document names the buyer and the unit price without VAT`
- `apps/web-app/e2e/tax-document.spec.ts > a VAT payer's 25 000 Kč payment issued without a buyer gets a receipt that is not a tax document and states no VAT`
