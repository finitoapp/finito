# 0018 The summary takes back a receipt in the export of the tax document replacing it

Status: accepted
Date: 2026-12-19

## Context

A tax document for a buyer can replace a receipt without one for the same
payment, days after it and in another month too (`tax-document/0022`). Both
documents stay. The documents' summary sums the receipt into its day's
takings and lists the tax document on its own (`closing/0017`), so one
supply was counted twice, and since `tax-document/0033` its VAT too. The
closings already count only the tax document.

Leaving the replaced receipt out is not stable: the receipt of 28 December
is in the December export the accountant booked, and the tax document of
3 January in the January export. A December export made again after
3 January would differ from the one booked.

An accountant books a later invoice for takings already booked by an
internal document that moves the takings onto the invoice's payment. The
VAT stays in the period of the day of supply, where the takings already
hold it; the invoice only moves the supply from the control statement's
A.5 to A.4 of that period. The user decided on 2026-12-19, after a review
from that point of view, for the variant below.

## Decision

- **The receipt stays in its own day's takings**, in the export of its
  period, as before.
- **The export holding the replacing tax document takes the receipt
  back** on a row of its own, right before the tax document's: `Druh`
  "oprava tržby – nahrazeno daňovým dokladem", `Den plnění` the receipt's
  day of supply, `Vystaveno dne` the tax document's day of issue, the day
  to book it on, the receipt's way of payment and currency, `Doklady`
  "<receipt> nahrazen <tax document>", every amount the receipt's below
  zero by the rates it holds, and no `Počet dokladů`, since it is no
  document. One row per replacement, never summed with another.
- **The tax document stays listed alone in full** (`closing/0017`), for
  the issued invoices and the control statement.
- **The summary has a `Vystaveno dne` column** after `Den plnění`: a row of
  one document (a document naming its buyer, a taking back) is booked on
  its day of issue; a day's sums leave it empty.
- **The records stay one row per document.** A receipt names the document
  that replaced it, issued by the time of the export, in `Nahrazen
  dokladem`, beside the tax document's `Nahrazuje doklad`.
- **The explanation behind the question mark** says that a later invoice
  takes its receipt back on a negative row dated by the receipt's day of
  supply, so an export can hold rows of an earlier month.

## Alternatives considered

- **Leaving out the receipt and its taking back when both fall in one
  export**: one row fewer in a month, but a second rule, and which export
  holds the taking back would depend on where a period's border falls.
- **Leaving out a replaced receipt**: an export already booked would
  change, and the supply would be counted twice across two months.
- **A taking back in the records too**: a row no document stands behind
  would be listed among the documents for the control statement.

## Consequences

- A receipt issued before `tax-document/0033` holds no rates, so its
  taking back goes under `Bez DPH`, as the receipt was counted.
- `Nahrazen dokladem` of a receipt is empty in an export made before the
  tax document was issued, and filled in one made after.
- A taking back carries its business activities as the receipt's lines
  give them (`closing/0012`).

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv over a receipt a tax document replaced (closing/0018) > keeps the receipt in its own day's takings and takes it back, dated by its day of supply, in the export of the tax document, so two periods count the supply once`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv over a receipt a tax document replaced (closing/0018) > counts the supply once when the receipt and its tax document fall in one export`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv over a receipt a tax document replaced (closing/0018) > lists each document once by records, the receipt naming the document that replaced it and the tax document the receipt`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed by day (closing/0017) > sums the documents of a day of supply by kind and way of payment, their goods by rate across the row, a correction too, and lists a document naming its buyer and its correction on their own`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > takes back a receipt in the summary of the export that holds the tax document replacing it, and names the replacement by records (closing/0018)`
- `packages/core/src/modules/accounting-export/accounting-export-queries.test.ts > the accountant export seeks a period's documents by year, never walks them all`
