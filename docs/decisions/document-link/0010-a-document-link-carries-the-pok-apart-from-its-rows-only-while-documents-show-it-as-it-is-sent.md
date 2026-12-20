# 0010 A document link carries the POK apart from its rows, only while documents show it as it is sent

Status: accepted
Date: 2026-12-20

## Context

A digital receipt made public the rows a document prints
(document-link/0005), its EET block among them. Documents now show their
POK only while Receipts say so (tax-document/0036). A link is published
once and its local copy deleted (document-link/0003), so what it carries is
decided as it is sent, and a POK the merchant chose not to show must not
leave the device in it.

## Decision

A receipt's row holds `documentLinkContent`, version 1 of
`DocumentLinkContentSchema`, and nothing else:

- the rows `documentPrintRows` prints without its EET block, the buyer
  included when the document names one, without the merchant's picture;
- the number, the issue time as printed, the total in minor units, the
  currency and the seller's name, which the viewer shows apart from the rows;
- an optional `eet`, only while documents show their POK as the receipt is
  sent and EET reports the document: `{ pok }` once EET confirmed it, and
  `{ pok: null }` while it had not. Without it, no POK is anywhere in the
  row.

No internal id leaves: not the document's, an item's, a catalog item's or a
transaction's. The viewer draws the rows as the print does and, below them,
the EET block `eet` names as a printout prints it (`documentLinkRows`); it
needs no domain logic.

## Alternatives considered

- **The POK among the rows, left out while documents hide it**: the row
  would still say nothing of the code but through its printed text, and the
  viewer could never tell whether a receipt carries one.
- **A version 2**: a viewer reading only version 1 would refuse every new
  receipt; an optional field leaves it reading them without the POK.

## Consequences

- A receipt sent before this decision prints its POK among its rows and has
  no `eet`; the viewer shows it as before.
- The viewer draws the POK below the footer, where the print has it above.
- The viewer is deployed before the apps that send `eet`.
- A field added to the content is public only once it is printed or added
  here; the schema's version says which projection a row holds.
- The buyer of a "Daňový doklad" is visible to whoever the link reaches.

## Enforced by

- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > carries the printed rows, buyer included, and the viewer's facts`
- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > carries no internal id: the document's, an item's, a catalog item's or a transaction's`
- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > prints no POK among its rows and carries it apart only while the document shows it`
- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > shows its POK below its printed rows, as a printout prints it`
