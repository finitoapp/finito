# 0019 The summary names an invoice's buyer and holds every rate of the account

Status: accepted
Date: 2026-12-19

## Context

The documents' summary lists an invoice to a business and its correction
on their own (`closing/0017`), but named neither the buyer nor the
document corrected, so the accountant still needed the records export to
book them among the issued invoices: the buyer's name, sídlo and DIČ are
what an invoice must state (§ 29 ZDPH), and an accounting program pairs
the partner by its IČO, which the buyer keeps since `tax-document/0035`.

Its rate columns were those of the rates the file held, so a month with
nothing sold at 12 % had no `Základ 12 %` column, and an import template
saved in an accounting program broke from month to month. A 0 % rate is
no rate in Czech VAT but an exempt supply with no tax, and a base and a
tax column for it said otherwise.

The user decided on 2026-12-19, after a review from a Czech accountant's
point of view, for the variant below.

## Decision

- **A row of one document naming its buyer names it**: `Opravuje doklad`
  (a correction's original), `Odběratel`, `Sídlo odběratele`,
  `IČO odběratele` and `DIČ odběratele`, after `Počet dokladů`. A day's
  sums and a receipt's taking back (`closing/0018`) leave them empty.
- **Every rate of a VAT payer's account has its columns**, in every
  period: its active rates, the higher first, every cell filled, `0,00`
  where nothing was sold at it. A rate the file holds that is not one of
  them (an archived rate on an old document) follows them, so the
  account's columns keep their places. Both summaries, the documents' and
  the sales'.
- **The goods at 0 % go under one `Osvobozeno` column**, after the rate
  columns and before `Bez DPH`, while the account has such a rate or the
  file holds one; no `Základ 0 %` and `DPH 0 %`.
- **`Bez DPH`** stays for the goods no rate covers, and is all a
  non-payer's summary has.
- **The explanation behind the question mark** says that the invoices
  carry their buyer and that the file always has every rate's columns.
- The records are unchanged.

## Alternatives considered

- **The buyer only in the records**, as `closing/0017` had it: two files
  to put together for one invoice's entry.
- **The rates the file holds**: the columns would move from month to
  month, and an import template with them.
- **A base and a tax column for 0 %**: a tax column always zero, and a
  rate that is none.
- **Every rate the account ever had**: an archived rate would keep a pair
  of empty columns in every file.
- **A flag for the control statement's A.4 or A.5**: the control
  statement is made from the records (`closing/0017`).

## Consequences

- A rate added to the account adds its columns to every later export, and
  an archived one drops its columns from a file that holds nothing at it,
  so an import template follows the account's rates, not the month's
  sales.
- A buyer given before `tax-document/0035` has no IČO, and its
  `IČO odběratele` is empty.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed for booking (closing/0019) > names the buyer of a document listed alone and the document a correction corrects, and nothing on a day's sums or a taking back`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed for booking (closing/0019) > holds a column for each rate of the account, the higher first, then the other rates of the file, the goods at 0 % as Osvobozeno, and the goods no rate covers as Bez DPH`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv summed by day (closing/0017) > sums the documents of a day of supply by kind and way of payment, their goods by rate across the row, a correction too, and lists a document naming its buyer and its correction on their own`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > gives a VAT payer's summary a column for each active rate of the account, sold at or not, and a non-payer's none (closing/0019)`
