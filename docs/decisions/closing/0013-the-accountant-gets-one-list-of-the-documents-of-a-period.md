# 0013 The accountant gets one list of the documents of a period

Status: superseded by closing/0014
Date: 2026-12-19

## Context

closing/0007 gave the accountant a ZIP of five CSV files: the closings,
their booking lines, every movement, the documents and the bitcoin
statement. The accountant books documents. The other four files reconcile
Finito with itself, and they make a package the accountant has to learn
before they can use it (decided 2026-12-19: "jen seznam dokladů, nic
víc"). A sale may go without a document, under its method's issuing policy
or staff's choice (eet/0019). Until now only `pohyby.csv` listed such a
sale.

## Decision

- **One file, `doklady-<first day>_<last day>.csv`**
  (`accountantExportFileName`), the documents issued in the period by their
  day of issue, a surplus document and its cancel included. Each row is a
  document and VAT rate, and with business activities on also a business
  activity (closing/0012). The columns are `doklady.csv`'s from
  closing/0007 without `Uzávěrka`. `loadAccountantExport` builds it and the
  app shares the file as it is, with no ZIP.
- **Nothing else.** No closings, no booking lines, no movements and no
  bitcoin statement. A sale without a document is not in the export, and
  the export does not warn about it: whether a sale gets a document is the
  merchant's setting, and the export lists what was issued.
- **Kept from closing/0007:** the format (`;`, CRLF, UTF-8 with a byte
  order mark, a decimal comma, Czech headers and values), Czech businesses
  only (`NotCzechBusiness`), no "exported" mark, and dedup by document
  number.
- The dialog shows the period, how many documents it holds and the file
  name. With no closings in the file, it no longer warns about a closing
  that is still syncing.

## Alternatives considered

- **List a sale without a document as a row without a number**: the file
  would stop being a list of documents, and a sale no document backs is the
  merchant's choice, not the accountant's record.
- **Warn in the dialog about sales without a document**: rejected on
  2026-12-19 for the same reason.
- **Keep the column `Uzávěrka`**: it named Finito's closings, which the
  accountant no longer gets. Dropping it moves `Zařízení` and `ID dokladu`
  one column left. The export has existed for nine days.

## Consequences

- Closings stay in the app (closing/0001–0011), but no export carries them.
- The accountant gets no bitcoin balances. Bitcoin takings are in the list
  as documents paid "bitcoinem". The statement can come back if an
  accountant asks for it.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > lists every document issued in the period and nothing else`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > refuses a business that is not Czech`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > accountantExportFileName > names the first and the last day of the period, and a summary as such`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv > writes a row per document and rate, the document's own amounts on its first row only`
- `apps/native-app/src/features/activity/closing-view.test.ts > the export's period (closing/0008) > covers whole Prague days, reversed days swapped`
- `packages/core/src/modules/shared/csv-utils.test.ts > formatCsv > writes a byte order mark, a header, semicolons, CRLF and RFC 4180 quoting`
- `packages/core/src/modules/shared/csv-utils.test.ts > csvAmount > writes every fraction digit of the currency with a decimal comma and no grouping`
