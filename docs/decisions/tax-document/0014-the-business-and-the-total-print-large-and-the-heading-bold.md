# 0014 The business and the total print large and the heading bold

Status: accepted
Date: 2026-12-04

## Context

A document printed in one plain type from its first row to its last
(`tax-document/0010`). A guest and an accountant look first for the
business, the kind of document and the total. The product owner asked on
2026-12-03 for a document that is nicely formatted.

A row on 58 mm paper holds 32 characters of the printer's normal type.
ESC/POS sets the size of the type with `GS !` and bold with `ESC E`, and
`GS !` sets only the size. Double width halves a row to 16 characters,
double height keeps the 32 columns. A printer keeps a size and an emphasis
until it is given another, so a row that sets neither prints in the weight
of the row before it.

## Decision

- A row's weight is plain, strong or large. Strong is bold. Large is bold
  at double height, in the same 32 columns.
- The weights are fixed and the merchant sets none. The seller's name that
  leads the document is large on every row it wraps onto, the heading is
  strong, the first row of the totals, the document's total, is large, and
  every other row is plain.
- A weight is an attribute of a `PrintRow` (`emphasis`, `size: "large"`),
  never text. It changes no character and no column, so the samples of
  `tax-document/0010` stand character for character.
- The receipt printer prints a large row with `GS ! 0x01` and `ESC E 1`
  and returns to the normal size right after it. Every row sets its own
  emphasis, so no row inherits a weight, in each printer characters option.
- A later way out draws strong as bold and large as bold at double height,
  from the same rows.

## Alternatives considered

- Double width. Rejected: it halves the columns and would need a second
  layout.
- The whole document as one raster image, in any type. Rejected: about
  70 kB a document over Bluetooth LE instead of 2 kB, and a second drawing
  beside the rows.
- Weights the merchant chooses. Rejected: a setting per row for no gain.

## Consequences

- A printer that ignores `GS !` prints a large row bold at the normal
  height and loses nothing.
- A row a later change adds is plain unless the layout gives it a weight
  where it composes it.
- Since `tax-document/0017` the total of a corrective document, "Rozdíl
  celkem" or "Vráceno celkem", is its large row, and the document's text
  names the total in a place of its own.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the business and the total of each sample print large and its heading strong, and every other row plain`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a business name of 40 characters prints large on both rows it wraps onto`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a business without a public name prints its legal name large`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a VAT payer's document paid by transfer the day after, with a tip and its EET code`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the same kind paid in cash, with a long name, a discount, an exempt line, the rounding and a tip`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a non-payer's receipt`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint > prints a large row at double height and in bold, and the plain row after it at neither, in %s`
