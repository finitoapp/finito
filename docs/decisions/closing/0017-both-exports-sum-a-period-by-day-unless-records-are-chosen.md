# 0017 Both exports sum a period by day unless records are chosen

Status: accepted
Date: 2026-12-19

## Context

The documents' list (closing/0014) and the sales export (closing/0015)
write a row per document or movement and VAT rate. A café issues dozens
to hundreds of documents a day, and an accountant books takings by day,
not receipt by receipt: the cash book goes day by day, a card acquirer
pays out daily, and each sale's day of supply is its day. The user decided
on 2026-12-19 that both exports offer a summary by day, and that it is the
default of both, and that the summary follows the usual practice: the
till's takings are booked as one document a day, an invoice to a business
on its own among the issued invoices, and the control statement is made
from the records.

## Decision

- **A choice in the export sheet**, beside the period: summary by day
  (`summary`, the default each time the sheet opens) or each record
  (`records`, closing/0014's and closing/0015's rows, unchanged).
- **A question mark beside the choice** opens an explanation in the
  sheet, worded per export: what the summary is for, and what the records
  are for (the control statement for the documents).
- **The file names say which**: `doklady-souhrn-<first>_<last>.csv` and
  `prodeje-souhrn-…` summed, `doklady-…` and `prodeje-…` by records, so the
  two are never booked together.
- **A summary is wide**: a row per group, and with business activities on
  per group and business activity, its goods by rate across the row, as
  the VAT return, the control statement and the accounting programs'
  imports lay them out. A base and a tax column for each rate the file
  holds, the higher first (`Základ 21 %`, `DPH 21 %`, `Základ 12 %`,
  `DPH 12 %`), then `Bez DPH` for the goods no rate covers; every cell is
  filled, `0,00` where a group has nothing at a rate. Since `closing/0019`
  every active rate of a VAT payer's account has its columns, and the
  goods at 0 % go under `Osvobozeno`.
- **The documents summed**: a group per day of supply, kind, way of
  payment and currency. The day of supply is a sale document's (its
  payment's day) or a correction's day of correcting: it, not the day of
  issue, puts the tax in a VAT period, and an invoice asked for the next
  day still belongs to the day it was paid. The documents are still the
  ones issued in the period (closing/0014). Since `tax-document/0034` a
  cancel of a surplus document takes that document's day of supply.
- **The day's sums hold the till's takings**: simplified tax documents,
  receipts, documents without a buyer above the limit, and their refunds,
  corrections and cancels, a corrective tax document of a simplified one
  included.
- **One document per group for a document naming its buyer**: an invoice
  to a business, and its correction, which carries the buyer over. The
  accountant books each among the issued invoices; summed into the day,
  it would be booked twice. They follow the day's sums, named by their
  number in `Doklady`.
- **The control statement comes from the records**, which name the buyer,
  their VAT number and the document corrected for each document; the
  summary names none of them. Since `closing/0019` a row of one document
  naming its buyer names them too.
- **Columns of the documents summed**: `Den plnění`, `Druh`,
  `Způsob platby`, `Doklady`, `Počet dokladů`, `Měna`, the rate columns,
  `Spropitné`, `Zaokrouhlení`, `Přeplatek`, `Celkem`, then
  `Činnost` while business activities are on. Since `closing/0018`
  `Vystaveno dne` follows `Den plnění`, and a receipt a tax document
  replaced is taken back on a row of its own.
- **`Doklady`** names each device's first and last document of the group in
  the order they were issued (`2026-A-000001 až 2026-A-000040,
  2026-B-000001`). Documents of another kind or way of payment may sit
  between them; `Počet dokladů` says how many the group holds.
- **The sales summed**: a group per day of supply, kind (sales, extra
  money, refunds below zero), way of payment and currency. Columns:
  `Den plnění`, `Druh`, `Způsob platby`, `Počet plateb`, `Měna`, the rate
  columns, `Spropitné`, `Zaokrouhlení`, `Přeplatek`, `Celkem`, then
  `Činnost`.
- **Every column sums**: with business activities on, a group's count,
  tips, rounding, money above the goods and total stand on the default
  business activity's row, which comes first, as a record's own amounts
  stand on its first row (closing/0012). Off, a group is one row.
- **A rate is a number in both exports and both details**: the percent as
  a spreadsheet reads it (`21`, `12`, `10,5`), not the hundredths the app
  keeps it in. In the records, `Sazba DPH` is empty for the goods no rate
  covers and `Název sazby` says `bez sazby`.
- Everything else is closing/0014's and closing/0015's: the format, the
  period, who may open which export.

## Alternatives considered

- **A summary of the whole period**: when the period is a month, that is
  the sum of a column of the daily file, and it hides the days the cash
  book and the card payouts are checked by.
- **Remembering the choice per device**: the summary is what an
  accountant asks for, so the default already fits; added when someone
  keeps switching it.
- **Summing a document naming its buyer too**: the invoice would sit in
  the day's sum and among the issued invoices, booked twice unless the
  accountant took it out by hand.
- **Listing every full and corrective tax document on its own**: at a VAT
  payer every refund at the till is a corrective tax document, so the
  summary would list each one.
- **The buyer's VAT number in the summary**: it is empty on every summed
  row, and the control statement is made from the records anyway. Taken
  up for the rows of one document by `closing/0019`, for booking them.
- **Summing by the day of issue**: a document issued after its day of
  supply would land in the wrong day, and across a month's end in the
  wrong VAT period.
- **A row per rate, as the records have**: the group's own amounts would
  stand on one of its rates' rows and leave the others empty, and an
  accounting program takes one entry with a column per rate.
- **Dropping the currency**: the summary still groups by it, and a
  business may have changed its currency within a period.

## Consequences

- A sum of a day's documents does not tell which document holds what; the
  records export of the same day does.
- An export is two files apart for the same period, and the names keep
  them apart.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed by day (closing/0017) > sums the documents of a day of supply by kind and way of payment, their goods by rate across the row, a correction too, and lists a document naming its buyer and its correction on their own`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed by day (closing/0017) > writes a row per business activity, the default's first holding the group's own amounts, and the goods no rate covers under Bez DPH`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv > writes a row per document and rate, the document's own amounts on its first row only`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > sums the sales of a day by kind and way of payment, refunds apart, counting the payments (closing/0017)`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > accountantExportFileName > names the first and the last day of the period, and a summary as such`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > salesExportFileName > names the first and the last day of the period, and a summary as such`
