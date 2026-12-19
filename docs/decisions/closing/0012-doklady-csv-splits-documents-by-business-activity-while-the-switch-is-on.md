# 0012 doklady.csv splits documents by business activity while the switch is on

Status: accepted
Date: 2026-12-18

## Context

A business with two lines of business, a café and a shop, wants its
accountant to see the takings of each (catalog/0017). A sale freezes each
item's business activity id, `null` meaning the default, and a document's
lines carry their item's id. `doklady.csv` (closing/0007) has a row per
document and VAT rate, plus a rate-less row for goods no rate covers, and a
document's own amounts stand on its first row only. Import templates often
read columns by position.

## Decision

- **Only while the switch is on.** With `businessActivitiesEnabled` off when
  the export is made, `doklady.csv` is the file it always was, row for row,
  and the export reads nothing more.
- **On, a row per document, VAT rate and business activity**, and a column
  `Činnost` **last**, so a template reading columns by position keeps
  working. Every row names a business activity. A document's rows go by
  business activity, the default first, then by name, each in its rates'
  order; its own amounts (tip, rounding, money above the goods, its total)
  still stand on its first row only, so every column sums.
- **The split.** Each recap row, and the rate-less rest, is divided by
  `splitByWeights`, weighed by each business activity's money at that rate
  (the lines' amount and discount; the rest by the lines without a rate).
  Total and tax are divided and each row's base is its total less its tax,
  so every column adds up exactly and every row's base and tax make its
  total. A row no money weighs goes whole to the default.
- **Where the weights come from:**

  | Document | Weights |
  |---|---|
  | Sale (receipt, tax document) | its own lines |
  | Correction of returned goods (`corrects: "lines"`) | its own lines, negative |
  | Correction of part of a payment (`"partOfPayment"`, no lines) | what the document it corrects (`originalDocumentId`) still held when it was issued: its lines and those of its corrections issued before, which are negative |
  | Correction of both (`"linesAndPartOfPayment"`) | its own lines, and the money they leave at a rate as a correction of part of a payment, over what the document still held less those lines |
  | Surplus document and its cancel (tax-document/0018) | each its own lines, so they cancel out per business activity |

- **Everything without an item's business activity is the default's**: a
  line of an item whose activity is `null`, a keypad line, a manual amount,
  a line naming no item, a row no line weighs. A tip, rounding or money above
  the goods belongs to no item, so a document carrying one whose goods give
  the default no row gets an empty default row first, holding those amounts.
- **Names are resolved when the export is made**: an item's business
  activity's row (`businessActivityNamesQuery`, deleted rows included, so a
  sale made before a delete keeps the name), else the default's row, else
  "Hlavní činnost" while the default was never named. A rename therefore
  renames the business activity in past periods' exports too. This narrows
  closing/0007's "an export made twice gives the same rows" to: the same,
  unless a business activity was renamed in between.
- **Documented takings only.** `doklady.csv` lists issued documents; a sale
  left without a document (the issuing policy "never" or "ask") is in no row
  and so in no business activity.

## Alternatives considered

- **Freezing the name at sale**: a typo fixed later would stay in every past
  export, and a renamed business activity would read as two (catalog/0017).
- **The column where it reads best, beside the rate**: shifts every later
  column for templates that read by position.
- **Weighing a correction of part of a payment by `paymentLine → item`**:
  the payment's lines carry a tax rate id, not the document's rate, and
  include tips; the corrected document's lines are the same goods at the
  rates its recap uses.
- **Weighing it by all the corrected document's lines**: goods returned by
  an earlier correction would be weighed again, and with two business
  activities at one rate one would go negative and the other keep money
  that was all returned.
- **Dividing base, tax and total each on its own**: every column adds up,
  but a row's base and tax can miss its total by a haléř, which an import
  checking them rejects.
- **A surplus document and its cancel whole under the default**: the
  surplus document is an ordinary sale until its cancel exists, which may
  fall in a later period, so it cannot be told apart when exported; split
  by their lines, the two cancel out per business activity wherever each
  falls.

## Consequences

- An accountant sums `Celkem za sazbu` per `Činnost` for each business
  activity's takings; `Spropitné`, `Zaokrouhlení` and `Přeplatek` sum to the
  default.
- `uzaverky-souhrn.csv` has no `Činnost` column yet.
- Turning the switch off drops the column from the next export; nothing
  written while it was on is lost.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > splits doklady.csv by business activity only while the switch is on, under the names it has now`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv by business activity (closing/0012) > divides a rate over the business activities of its lines, the shares adding up exactly, named in the last column`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv by business activity (closing/0012) > divides a non-payer's rate-less rest over its lines without a rate`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > weighs a correction of part of a payment by what its document still held after earlier corrections`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv by business activity (closing/0012) > makes every row's base and tax add up to its total`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv by business activity (closing/0012) > weighs a correction of goods by its own lines, and the money of part of a payment by what its document still held`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv by business activity (closing/0012) > keypad lines and tips are the default's, and a surplus document and its cancel cancel out per business activity`
