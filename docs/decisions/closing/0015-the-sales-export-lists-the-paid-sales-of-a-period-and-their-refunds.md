# 0015 The sales export lists the paid sales of a period and their refunds

Status: accepted
Date: 2026-12-19

## Context

The business wants its sales of a period in a spreadsheet, not only its
documents (closing/0014): a sale may go without a document (eet/0019), and
the documents do not name the payment. Statistics already count a sale by
the day it was created and a refund by the day it was paid out. A closing
already makes each sale and refund into a movement: its money, tip,
rounding and money above the goods, its method, and its VAT from its
document, or from its lines without one (closing/0004, closing/0011). The
user decided on 2026-12-19: refunds as rows below zero, paid sales only,
Czech headers like the documents' list, and the business-activity split
from the start.

## Decision

- **One file, `prodeje-<first day>_<last day>.csv`**
  (`salesExportFileName`), built by `loadSalesExport` and shared as it is.
  Its format is `doklady.csv`'s: `;`, CRLF, UTF-8 with a byte order mark,
  a decimal comma, and Czech headers and values in every language of the
  app. Any business gets it, of any country.
- **What it lists:**
  - Each paid sale created in the period, by `payment.createdAt`, the day
    of supply. A paid sale is one whose money covers its goods
    (`derivePaymentSettlement` settles it). A pending, canceled, expired
    or underpaid payment is no sale.
  - Extra money that came for such a sale after it was covered, as
    `dodatečná platba`.
  - Each refund of a paid sale paid out in the period, by `refundedAt`,
    below zero.
  - Each row is the movement a closing would book (`paymentMovements`,
    `refundMovement`), whether a closing took it or not, and with nothing
    held back.
- **Rows.** A row per movement and VAT rate, and with business activities
  on also per business activity, named in a last column `Činnost`
  (closing/0012). A movement's own amounts (tip, rounding, money above the
  goods, its total) stand on its first row only, so every column sums. The
  weights of the split are the movement's lines. A refund of money with no
  goods of its own goes by the lines of the sale it returns.
- **Columns:** `Číslo platby` (as staff reads it, payment/0039), `Druh`
  (prodej, vrácení, dodatečná platba), `Den plnění`, `Čas platby` (when the
  money moved), `Stůl`, `Sazba DPH`, `Název sazby`, `Měna`, `Základ`, `DPH`,
  `Celkem za sazbu`, `Spropitné`, `Zaokrouhlení`, `Přeplatek`,
  `Celkem platby`, `Způsob platby`, `Číslo dokladu` (empty for a sale
  without one), `Zařízení`, `ID platby`, then `Činnost` while business
  activities are on.
- **Where.** A download button at the end of Activity's sales filters,
  behind `stats`, opens the same period sheet as the documents' export
  (closing/0008), on the last month.
  Narrowed by navigation/0024: the button is an icon at the end of
  Activity's header.
  Narrowed by settings/0014: where the account's day ends after midnight, a
  day of the file differs from the same day in Statistics, and the sheet
  says that it counts from midnight.

## Alternatives considered

- **A refund as a column of its sale**: a refund paid out in another
  period would move that period's sales, and the file would not sum to
  what Statistics show.
- **Every payment with its state**: a payment that brought no money is no
  sale, and the business would have to filter it out to count anything.
- **Headers in the app's language**: one format for both exports keeps a
  spreadsheet template working for either, and both name the same Czech
  methods and kinds.

## Consequences

- A payment confirmed paid that no money ever came to is not listed,
  as a closing does not book it.
- Sales and documents pair through the document number: the sales export
  names it, the documents' list names no payment (closing/0014).

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > lists the paid sales by rate and their refunds below zero, a sale without a document too, and no unpaid payment`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > splits each sale and refund by business activity while the switch is on, money back with no goods by what the payment sold`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > lists a business of any country`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > salesExportFileName > names the first and the last day of the period, and a summary as such`
- `packages/core/src/modules/shared/csv-utils.test.ts > formatCsv > writes a byte order mark, a header, semicolons, CRLF and RFC 4180 quoting`
- `packages/core/src/modules/shared/csv-utils.test.ts > csvAmount > writes every fraction digit of the currency with a decimal comma and no grouping`
