# 0022 A tax document for a buyer replaces a receipt without one, and the receipt is kept

Status: accepted
Date: 2026-12-05

## Context

Above 10 000 Kč a VAT payer's guest who names no buyer gets a "Doklad o
zaplacení" that is not a tax document (`tax-document/0016`). That choice was
final: an issued document never changes (`tax-document/0006`), a save of
the buyer wrote nothing for a payment that had a document
(`tax-document/0016`), and a business that asked afterwards was served by a
refund and a new charge.

A VAT payer owes a tax document for a supply to a taxable person or a legal
entity (ZDPH § 28 odst. 1 písm. a)), within 15 days (§ 28 odst. 8). The duty
follows from the supply, not from what the guest said at the till. A tax
document holds its day of issue, and the day of the supply when the two
differ (§ 29 odst. 1 písm. g), h)). The receipt without a buyer states no
VAT, so nobody owes VAT for having issued it (§ 108 odst. 4 písm. g)).

The refund and new charge dated the supply by the new payment
(`issueDraft`), made the guest pay again, and sent EET a reversal and a
second sale for one dinner.

A payment can hold more than one document (`tax-document/0002`). A document
that corrects nothing and was not cancelled stands for its payment
(`tax-document/0017`, `tax-document/0018`).

## Decision

- For a payment whose only standing document is a receipt without a buyer
  that no document names as its original, the payment detail of both apps,
  on every device of the account, offers a tax document for a buyer and
  says that a tax document is due within 15 days of the payment
  (`soleStandingReceiptWithoutBuyer`, `derivePaymentDocumentsView`). The offer stays
  after the 15 days.
- The offer opens the buyer form of `tax-document/0016`, with its lookup by
  the IČO. Saving it, behind the `confirm` permission through
  `pressBehindPermission`, issues the document on that device at once
  (`replaceReceiptWithTaxDocument`). Inside the lock of `tax-document/0004`
  the device reads the payment's documents and facts again through queries
  no screen reads (`documentsBesideDocumentQuery`,
  `paymentOfDocumentFactsQuery`), asks the same rule, and writes one batch:
  the buyer into the payment's input row in place of `"none"`, with
  `deviceId` and `givenAt`, and the document with its own number.
- The document is a "Daňový doklad" (`fullTaxDocument`) of the same
  payment. It is drafted as a first document is (`draftDocument`): the
  lines the payment paid, each at its rate with its unit price without VAT,
  the seller of the day of issue, the buyer. No refund and no new payment
  is needed, and nothing is sent to EET.
- It names the receipt. Its row holds the receipt's id in
  `replacedDocumentId`, and its content the receipt's number, which prints
  as the row "Nahrazuje" under its own number. Issued on a later day than
  the payment, it holds the day of the payment as "DUZP".
- The receipt row never changes. A receipt a document names in
  `replacedDocumentId` no longer stands, in both definitions of standing
  (`standingDocumentRows`, `isStandingDocument`). The payment is then one
  with one document: it carries no notice or mark of two documents and no
  cancel, the bill's other payments subtract its lines once, and a refund
  is corrected against the tax document by an "Opravný daňový doklad" that
  names the buyer (`tax-document/0017`). The payment detail shows both
  documents and says on the receipt which document replaced it.
- The device issues only when the payment's input row is there and the
  draft is a full tax document whose goods total equals the receipt's
  (`draftTaxDocumentReplacing`, which the payment detail asks too). When the
  account stopped being a VAT payer, a value of the identity or a line's
  rate is gone, or the lines add up differently, the payment detail offers
  nothing and says the tax document is issued outside the app. It says the
  same for a receipt a refund corrected.
- A save that arrives after the receipt stopped being replaceable issues
  nothing and answers `ReceiptNotReplaceable`. Over an input row this
  version cannot read the payment detail still offers the tax document, and
  the save answers `UnreadableDocumentInput`, as the buyer form of
  `tax-document/0016` does. The press of both apps shows each
  (`replaceReceiptRefusal`), and two presses issue one document.
- Before staff issues without a buyer, the payment detail says that the
  document is not a tax document and that one can be issued for a buyer
  afterwards.

## Alternatives considered

- **Keeping the refund and the new charge.** The new document dates the
  supply by the new payment, and the guest pays again.
- **Cancelling the receipt with a "Doklad o vrácení platby" and issuing
  again.** A cancel takes back the VAT a surplus document states
  (`tax-document/0018`). The receipt states none, so the cancel would be a
  third document saying money went back when none did.
- **Naming the receipt in `originalDocumentId`.** That column means
  "corrects", and every reader would take the tax document for a corrective
  one that does not stand.
- **The link only in the frozen content.** The standing rule also runs in
  SQL, which would have to read JSON.
- **Copying the lines and the seller from the receipt.** The receipt's
  lines hold no rate, and a document's seller is the identity at issue
  everywhere else.

## Consequences

- This reading is ours. No authority read for it describes a tax document
  issued after a receipt that was not one. It is question 13 for the tax
  adviser (`tax-documents-leave-experimental`), together with the move of
  the sale from section A.5 to section A.4 of the kontrolní hlášení.
- A tax document issued in a later period than its supply changes the
  kontrolní hlášení of the earlier one. The app has no list of documents
  for the accountant. The document prints its "DUZP", and the merchant
  hands it to the accountant.
- A line holds its rate by id, so a document issued late states the
  percentage the rate has at issue, and the seller is the identity of the
  day of issue. Both hold for every document issued late. This record lets
  the gap grow past 15 days.
- Two offline devices that each replace the receipt leave two standing tax
  documents. The payment detail says the payment has two documents and
  offers to cancel one (`tax-document/0018`).
- A refund corrected against the receipt on a device that had not seen the
  tax document leaves the receipt with a "Doklad o vrácení platby" and the
  tax document stating the returned goods. The payment detail says the tax
  document is corrected outside the app.
- The app cannot tell a business from a private guest, and the DIČ stays
  optional, so a private guest can get a tax document too. The merchant
  owes the VAT either way.
- A device on a version before this record reads the replaced receipt as
  standing, says the payment has two documents and offers to cancel one,
  until it is updated.
- A buyer on an issued "Daňový doklad" still cannot be changed, and a
  simplified document up to 10 000 Kč is not replaced by a full one, since
  it already is the tax document § 28 owes (§ 30).

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > standingDocumentRows > a receipt a tax document replaced no longer stands, and the tax document does`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > standingDocumentRows > a document an earlier version wrote, which names no receipt in its row or its content, still reads, stands and prints no Nahrazuje`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > soleStandingReceiptWithoutBuyer > is the receipt without a buyer that is the payment's only standing document, and it can be replaced`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > soleStandingReceiptWithoutBuyer > cannot be replaced once a refund corrected it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > soleStandingReceiptWithoutBuyer > is none while two documents stand`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > soleStandingReceiptWithoutBuyer > is the receipt left standing once the other of two receipts was cancelled, and none once both were`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > soleStandingReceiptWithoutBuyer > is none for a simplified document, a non-payer's receipt, a full tax document and a receipt already replaced`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > draftTaxDocumentReplacing > drafts a full tax document for the buyer that names the receipt, each line at its rate, and gives the buyer in place of none`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > draftTaxDocumentReplacing > drafts none once the account stopped being a VAT payer, or the rate of a line was removed`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > draftTaxDocumentReplacing > drafts none when the goods no longer add up to the receipt's total`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > draftTaxDocumentReplacing > drafts none for a payment whose input has not arrived`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > offers a tax document for the receipt that is the payment's only document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > offers none for a simplified document or a full tax document`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > shows the receipt and the tax document that replaced it as one standing document, with no cancel and no second offer`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > two tax documents two devices issued for one receipt both stand, and each can be cancelled`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > sends a receipt a refund corrected outside the app`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > sends a receipt whose tax document would not match it outside the app`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > still offers the tax document over an input of a newer app, whose save answers to update the app`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView: a tax document after a receipt without a buyer > says the tax document is corrected outside the app when a refund corrected the receipt it replaced`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a tax document issued six days after a receipt without a buyer names the receipt under its number and the day of the payment as DUZP`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a tax document issued on the day of the payment names the receipt and holds no DUZP`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > the device where staff saves the buyer issues a Daňový doklad at once, with its own series number, that names the receipt and the day of the payment, and the receipt stays as issued`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a second save, on the same device or on one the tax document reached, issues nothing and says the receipt can no longer be replaced`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a save over an input this app cannot read leaves it as it was and issues nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a payment with a receipt and the tax document that replaced it carries no mark of two documents, offers no cancel and gets no third document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > the rest of a bill of 21 menus lists 1× Svatební menu when the replaced receipt and its tax document each list 20`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > two devices that each replace the receipt offline leave two standing tax documents, and cancelling one leaves the payment with one`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a refund of one menu after the tax document gets an Opravný daňový doklad of the tax document that names the buyer, and no Doklad o vrácení platby`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a receipt a refund corrected is not replaced, and its payment detail sends the tax document outside the app`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a tax document after a receipt without a buyer > a receipt of an account that stopped being a VAT payer is not replaced`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > offers a tax document for a buyer after a receipt without one, with the 15 days`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > sends a tax document the app cannot issue or correct after a receipt outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > the warning before a receipt without a buyer says a tax document can follow for a buyer`
- `packages/app-shared/src/payment-documents.test.ts > replaceReceiptRefusal > says a receipt that can no longer be replaced is not, that an input of a newer app cannot be changed here, and nothing once the tax document was issued`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > after a receipt without a buyer > offers a tax document for a buyer and says it is due within 15 days, and still offers it 30 days after the payment`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > after a receipt without a buyer > shows the receipt and the tax document that replaced it, says on the receipt which document replaced it, and nothing about two documents`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > after a receipt without a buyer > offers no tax document for a receipt a refund corrected, or one of an account that stopped being a VAT payer, and says it is issued outside the app`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > after a receipt without a buyer > says the tax document is corrected outside the app when a refund corrected the receipt it replaced`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > after a receipt without a buyer > the offer opens the buyer form, and a buyer found by its IČO is saved into a Daňový doklad that names the receipt`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > after a receipt without a buyer > a save after the receipt was replaced elsewhere issues nothing and says the receipt can no longer be replaced`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > after a receipt without a buyer > two presses of the save ask for the permission once and issue one tax document`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > after a receipt without a buyer > a device without the permission saves no buyer and issues nothing`
- `apps/web-app/e2e/tax-document.spec.ts > a company that asks after a 25 000 Kč receipt without a buyer gets a Daňový doklad for the same payment, entered by its IČO, that names the receipt it replaces`
- `apps/web-app/e2e/tax-document.spec.ts > refunding one menu after a tax document replaced the receipt issues an Opravný daňový doklad of the tax document, with its buyer`
