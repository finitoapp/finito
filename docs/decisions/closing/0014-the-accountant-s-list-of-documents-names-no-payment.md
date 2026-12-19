# 0014 The accountant's list of documents names no payment

Status: accepted
Date: 2026-12-19

## Context

closing/0013 gave the accountant one `doklady.csv` of the period, with
the number of the payment each document was issued for. The accountant
books documents and has no use for the payment behind one. A payment
number tells which sale it was, and the accountant should not learn that
(decided 2026-12-19). The sales export (closing/0015) lists payments for the
business itself.

## Decision

- **One file, `doklady-<first day>_<last day>.csv`**
  (`accountantExportFileName`), the documents issued in the period by their
  day of issue, a surplus document and its cancel included. Each row is a
  document and VAT rate, and with business activities on also a business
  activity (closing/0012). `loadAccountantExport` builds it and the app
  shares the file as it is.
- **No payment in it.** No `Číslo platby` column. The columns are
  closing/0013's without it, so `Zařízení` and `ID dokladu` move one column
  left. `exportDocumentsQuery` does not read the payment number either.
- **Nothing else**, as in closing/0013: no closings, no movements and no
  bitcoin statement, and no sale without a document and no warning about
  one.
- **Kept from closing/0013:** the format (`;`, CRLF, UTF-8 with a byte
  order mark, a decimal comma, Czech headers and values), Czech businesses
  only (`NotCzechBusiness`), no "exported" mark, and dedup by document
  number.

## Alternatives considered

- **Keep the payment number for pairing with the sales export**: pairing
  is the business's job, and the sales export names each sale's document,
  so the business can pair them from that side.

## Consequences

- The accountant cannot tell from the file which sale a document was
  issued for. A sale the document comes from is found by its document's
  number in the sales export.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > lists every document issued in the period and nothing else`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > refuses a business that is not Czech`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > accountantExportFileName > names the first and the last day of the period, and a summary as such`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv > writes a row per document and rate, the document's own amounts on its first row only`
- `apps/native-app/src/features/activity/closing-view.test.ts > the export's period (closing/0008) > covers whole Prague days, reversed days swapped`
- `packages/core/src/modules/shared/csv-utils.test.ts > formatCsv > writes a byte order mark, a header, semicolons, CRLF and RFC 4180 quoting`
- `packages/core/src/modules/shared/csv-utils.test.ts > csvAmount > writes every fraction digit of the currency with a decimal comma and no grouping`
