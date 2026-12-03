# 0010 A document is laid out at 32 columns, and is the same rows on every way out

Status: accepted
Date: 2026-12-03

## Context

A business guest is owed a tax document and a consumer a receipt on request
(ZDPH § 28, zákon o ochraně spotřebitele § 16), and the café hands it over
on 58 mm thermal paper: 32 characters of a fixed-width type per row
(`RECEIPT_LINE_WIDTH`). A simplified tax document must hold the seller, the
number, the day of issue, the day of the supply when it differs, what was
sold, and per rate the rate and the amount including VAT (§ 30a, § 29
odst. 1). An exempt supply must say that it is exempt (§ 29 odst. 2
písm. a)). A document must stay legible (§ 34 odst. 1).

The printer wraps a row longer than 32 characters by itself
(`wrapPrintLine`), which would split an amount from its line or break a
recap figure in two. A printer set to characters without diacritics prints
an unknown character as `?` (`receipt-printer/0002`).

## Decision

- Core turns a document's frozen content into `PrintRow`s composed at 32
  columns (`documentPrintRows`), from the same Czech wording the payment
  detail shows (`documentText`). No row it composes is longer than 32
  characters, so the printer never wraps one.
- Every document is the same blocks in the same order: seller, heading with
  number and dates, lines, recap per rate (a VAT payer's document only),
  totals, payment method, EET code.
- A row with a text and an amount is one left-aligned row padded with
  spaces. An amount that does not fit beside its text moves to a row of its
  own, right-aligned.
- A seller row is centered and wraps at a space, with a one-letter word kept
  with the word after it. An item's name wraps at a space.
- The recap is a table of rate, base, VAT and total while every figure, its
  sign included, is at most 8 characters and no rate touches its base.
  Otherwise every rate is a row `DPH 21 %` and three labeled rows. Exempt
  lines have one labeled row with their total.
- The EET code is under its label on two rows, broken after its fourth
  group.
- Only `x`, `-`, `%`, `/` and `:` carry the structure, so every printer
  characters option prints them, and letters fold to their base letter
  where an option lacks them.
- The rows are the one drawing of a document for every way out. A later
  page or PDF draws the same rows.

## Alternatives considered

- Letting the printer wrap. Rejected: it splits amounts and recap figures.
- A layout per output. Rejected: two drawings of one legal document drift.
- Storing the rows with the document. Rejected: the law binds the content
  (§ 34), which is frozen (`tax-document/0006`). A later layout reprints an
  old document with the same content, and the tests below hold the layout
  still.

## Consequences

- A change of the layout shows as a failing sample in the tests.
- A reprint of an old document after a layout change looks like the new
  layout and holds the same content.
- A name no printer characters option holds prints `?` in that name only.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a VAT payer's document paid by transfer the day after, with a tip and its EET code`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the same kind paid in cash, with a long name, a discount, an exempt line, the rounding and a tip`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a non-payer's receipt`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > moves an amount that does not fit beside its line to a row of its own, right-aligned`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > lays a recap with a figure of 10 000,00 or more out as labeled rows, one figure per row`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > every row reads in all three printer characters options, with no question mark`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > without diacritics the letters fold and every number prints as issued`
