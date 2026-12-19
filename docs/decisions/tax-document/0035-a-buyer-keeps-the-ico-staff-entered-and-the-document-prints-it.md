# 0035 A buyer keeps the IČO staff entered, and the document prints it

Status: accepted
Date: 2026-12-19

## Context

The buyer form takes an optional IČO, which only looked the buyer up in
ARES: neither the input row nor the document held it, and the document
printed the name, the sídlo and the DIČ the law asks for (ZDPH § 29
odst. 1 písm. c), d), `tax-document/0016`). An accountant importing the
issued invoices pairs a partner with its address book by its IČO (Money
S3 does), and an IČO cannot be told from a DIČ, which for a person holds a
birth number. The user decided on 2026-12-19 to keep it.

## Decision

- **The buyer holds the IČO staff entered** (`registrationNumber`), in the
  payment's input row and on the document, beside the name, the sídlo and
  the DIČ (`giveBuyer`, `replaceReceiptWithTaxDocument`). It is optional:
  no IČO entered, nothing kept, and a buyer given before stays as it was.
- **Only a valid IČO is kept** (eight digits with their check digit,
  `IcoSchema`). An entry that is no IČO, eight characters or more or not
  only digits, says so under the field and blocks the save until staff
  corrects or clears it (`invalidRegistrationNumber`, `buyerToSave`), so
  a document never prints a mistyped one.
- **The document prints it** under the buyer's sídlo, above the DIČ, as
  "IČO: 88403173". The field's description says that it is printed.
- **The records of `doklady.csv` name it** in `IČO odběratele`, after
  `Sídlo odběratele`.
- What the lookup fills and how a replaced IČO refills the form stay
  `tax-document/0016`'s.

## Alternatives considered

- **Keeping the IČO without printing it**: the document is what the buyer
  books from, and an invoice to a business customarily carries it.
- **Keeping whatever staff typed**: a mistyped IČO would be printed and
  pair the invoice with the wrong partner.

## Consequences

- A document issued before names no IČO, and its rows in the export leave
  `IČO odběratele` empty.
- An app version before this one reads a buyer with an IČO, drops it from
  the documents it issues, and keeps it in the input row (`tax-document/0016`).

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > a buyer saved after a lookup by its IČO holds the IČO, in its input and on its document`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a buyer's IČO prints under its sídlo, above its DIČ, and a buyer given without one prints none`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv > writes a row per document and rate, the document's own amounts on its first row only`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > fills the name, the sídlo and the DIČ the register holds for an entered IČO, and saving issues the document with them and the IČO`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > an IČO that is no IČO says so and saves nothing until staff clears it`
- `apps/web-app/src/features/activity/payment-detail-buyer.test.tsx > PaymentDetailBuyer > after a receipt without a buyer > the offer opens the buyer form, and a buyer found by its IČO is saved into a Daňový doklad that names the receipt`
