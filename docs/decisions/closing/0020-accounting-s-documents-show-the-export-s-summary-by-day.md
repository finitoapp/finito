# 0020 Accounting's documents show the export's summary by day

Status: accepted
Date: 2026-12-19

## Context

Accounting's Documents list the month's documents by their day of issue.
The accountant gets them summed by day of supply in `doklady-souhrn-….csv`
(`closing/0017`, `closing/0018`). A business had to open the CSV to see
what the accountant will book for a day, and a second summary drawn on its
own would sooner or later differ from it.

A review from a Czech accountant's point of view asked that a day show its
takings as one internal document apart from the invoices, the money by way
of payment, the day a row is booked on when it is not the day of supply, and
the rows of an earlier month under a heading of their own.

## Decision

- **Documents get a third view, "Souhrn po dnech"** (Finito,
  `?kind=summary`), beside all documents and the corrective ones.
- **It is the export's summary, by construction.** For the month shown it
  takes the days the export sheet opened on that month exports
  (`monthExportDays`, `exportDays`), reads them by the export's own queries,
  composes them by `composeExportedDocuments`, sums them by
  `summarizeDocuments` and reads each row by `describeSummaryRow`, as
  `loadAccountantExport` does, which formats the CSV from the same rows.
  Only `summarizeByDay`, which splits the rows into days, is the screen's.
- **A day of supply is a card**, the newest first: its takings (every row
  but a document naming its buyer, a taking back included) with their sum,
  the documents naming a buyer under "Faktury · účtují se zvlášť",
  and all the day's money by way of payment, a cancel's under "storno bez
  platby", so the ways of payment add up to the day. A row carries the
  CSV's cells: its amounts by rate, and the group's count, tip, rounding,
  overpayment and `Celkem` on the group's first row only, as the CSV
  writes them by business activity; a row is booked on its day of issue
  when it is not the day of supply, and a taking back says so.
- **A day in two currencies is two cards**, one per currency, never
  summed, as the CSV's `Měna` keeps them apart. A document is in CZK only
  today, so this holds for when it is not.
- **Days before the month** (a correction or a taking back of an earlier
  supply) come last, under a heading of their own.
- **Its columns are the CSV's** (`summaryRateColumns`, `closing/0019`): a
  base and a tax for every active rate of a VAT payer's account, then the
  other rates the month holds, `Osvobozeno` for exempt supplies, and a
  document listed alone names its buyer.
- **The cards are drawn by business activity while the switch is on**
  (`closing/0012`), a row per activity, as the CSV.

## Alternatives considered

- **A day's sum under each day of the list of documents**: the list goes by
  day of issue, the summary by day of supply, so a day's sum would not be
  the CSV's.
- **A summary computed by the screen from the list's own query**: two flows
  that would need a test to keep them equal, and would still drift where
  no test looks.
- **Month cards by day of supply** (the review's seventh point): left out;
  the export sheet already gives a month.

## Consequences

- A change to the export's summary changes the screen with it.
- The screen reads the whole month's documents at once, as the export does.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > summarizeByDay (closing/0020) > adds up, day by day, to the export's summary %s, which is written from the same rows`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > summarizeByDay (closing/0020) > splits a day into its takings and the documents naming a buyer, each currency apart, the newest day first, a supply before the period earlier`
