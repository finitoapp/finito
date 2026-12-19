# 0007 The accountant gets five Czech CSV files of a period, for a Czech business, and dedups by number

Status: superseded by closing/0013
Date: 2026-12-10

## Context

The merchant's accountant needs Finito's closings, their movements, the
documents and the bitcoin in a form any accounting program or spreadsheet
reads (decided 2026-12-10: CSV only for now, XML and connectors later). The
programs summarise and post once, and correct by new documents, never by
edits. Czech Excel opens a `;`-separated UTF-8 file with a byte order mark,
as the EET log's export already writes it. A document's own wording is Czech
in every language (tax-document/0006). There is no official ČNB rate for
bitcoin, and Finito keeps no rate of its own besides each payment's quote.

## Decision

- **One ZIP of five files for a period** `[from, to)`, named
  `ucetni-<first day>_<last day>.zip` (`accountantExportFileName`), the
  files built by `loadAccountantExport` and zipped by the app:
  - `uzaverky.csv`: a row per closing pressed in the period and currency:
    its number, press, period, device, takeover, previous number, whether
    all its entries synced, counts, takings, tips and whom they belong to,
    refunds, corrections, the cash movement, the owner's deposit
    (closing/0006), the held-back movements, the document range, how many
    of its entries another closing keeps (closing/0002), late movements.
  - `uzaverky-souhrn.csv`: the booking lines, a row per closing, day of
    supply, movement kind, method, line and VAT rate, signed. Tips,
    rounding and money above the goods are lines without a rate ("mimo
    základ"), tips with whom they belong to; a refund's goods are what its
    corrective document states, the rest of its money above the goods
    (tax-document/0017), and a refund with no corrective document because
    it returned only money above the goods (`refundCorrectsNothing`) books
    all its money above the goods; a split sale books each
    method's share of its goods and VAT, in proportion to its money; the
    owner's deposit is cash in for the bitcoin and for what was owed, or
    the owner's debt when unconfirmed; a day of supply before the
    closing's period is late. Cash lines are the pokladní doklad, the
    others an interní doklad.
  - `pohyby.csv`: every entry of those closings as frozen, then every
    movement no closing holds yet with a moment before the period's end,
    as "neuzavřeno" with why: its document or corrective document waits,
    two documents, or it came after the last closing.
  - `doklady.csv`: a row per document issued in the period (by its day of
    issue) and VAT rate, a surplus document and its cancel included,
    with the buyer, what it corrects or replaces, the payment and the
    closing whose entry names it. A document's own amounts stand on its
    first row only, so every column sums.
  - `bitcoin.csv`: the statement of each Spark wallet, the coins Finito
    holds: its balance at the period's start and end and every movement
    between (a receipt with its payment and money, a withdrawal and its
    fee apart, anything else). Cashu and Lightning address coins are held
    outside Finito and listed as receipts only. The closing balance
    carries the latest quote of a bitcoin payment in the period as an
    informative rate, or none. Every row says whose the bitcoin is.
- **Format.** `;`-separated, CRLF, UTF-8 with a byte order mark, RFC 4180
  quoting (`formatCsv` in `shared/csv-utils.ts`, which the EET log's CSV
  shares). Amounts with every fraction digit of their currency, a decimal
  comma and no grouping; days `yyyy-MM-dd`, times `yyyy-MM-dd HH:mm:ss` in
  Europe/Prague; headers and values in Czech, never translation keys.
- **Czech businesses only.** For any other country, or none, the export
  refuses with `NotCzechBusiness`.
- **No "exported" mark.** The period picks the rows and every row carries
  the closing's or the document's number, so an export made twice, or on
  two devices, gives the same rows and the accountant dedups by number.
- **A closing still syncing** is exported with what synced and named in
  `incompleteClosings`, for the app to warn.

## Alternatives considered

- **A per-document export** (each document a prodejka): safe only once
  document numbers are unique (tax-document/0026); summaries per closing
  do not depend on it.
- **Marking what was exported**: one more synced value two devices can
  disagree on; the numbers already make a repeated export harmless.
- **A live exchange rate at the period's end**: a network call for a value
  that is informative anyway.

## Consequences

- The accountant maps methods and rates to accounts themselves; the
  mapping comes with the XML formats.
- A month with no bitcoin payment has no informative rate on the
  statement.
- With business activities on, `doklady.csv` splits each document's rows
  by business activity in a last column, and a renamed business activity
  renames past exports too (closing/0012).

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > gives the five files of the closings, movements, documents and bitcoin of the period`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > refuses a business that is not Czech`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > accountantExportFileName > names the first and the last day of the period, and a summary as such`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatClosingsCsv > writes a row per closing with its totals, tips, refunds, cash, the owner's deposit and the held back`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatClosingSummaryCsv > books each closing, day, kind, method and rate signed, with tips, rounding and the owner's deposit outside the base`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatClosingSummaryCsv > books an unconfirmed deposit as owed by the owner, not as cash`
- `packages/core/src/modules/accounting-export/accounting-export-utils.test.ts > refundMovement > books money above the goods its corrective document states outside the base, not as goods without a rate`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a refund of only the money above the goods, with no corrective document, is booked outside the base`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatMovementsCsv > lists closed movements as frozen and unclosed ones with why, with refund, card and bitcoin details`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv > writes a row per document and rate, the document's own amounts on its first row only`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatBitcoinCsv > states a Spark wallet's balances and movements, and coins held outside Finito as receipts only`
- `packages/core/src/modules/shared/csv-utils.test.ts > formatCsv > writes a byte order mark, a header, semicolons, CRLF and RFC 4180 quoting`
- `packages/core/src/modules/shared/csv-utils.test.ts > csvAmount > writes every fraction digit of the currency with a decimal comma and no grouping`
- `packages/core/src/modules/shared/csv-utils.test.ts > csvTime > writes the moment in Prague, summer and winter time`
