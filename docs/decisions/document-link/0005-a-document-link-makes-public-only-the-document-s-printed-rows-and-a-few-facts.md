# 0005 A document link makes public only the document's printed rows and a few facts

Status: superseded by document-link/0010
Date: 2026-12-18

## Context

Whoever holds a link reads every value its row ever held
(document-link/0001), and a link can be forwarded. A document's frozen
content keeps ids beside its lines and its settlement (tax-document/0006)
that no customer needs. Every way a document leaves the device prints the
same rows (tax-document/0010).

## Decision

A receipt's row holds `documentLinkContent`, version 1 of
`DocumentLinkContentSchema`, and nothing else:

- the rows `documentPrintRows` prints, the buyer included when the
  document names one, without the merchant's picture;
- the number, the issue time as printed, the total in minor units, the
  currency and the seller's name, which the viewer shows apart from the rows.

No internal id leaves: not the document's, an item's, a catalog item's or a
transaction's. The viewer draws the rows as the print does and needs no
domain logic.

## Alternatives considered

- **The document's whole content**: the viewer could lay it out its own
  way, but the ids and every later field of the content would be public.
- **The merchant's picture**: left out for its size; a version 2 can add it.

## Consequences

- A field added to the content is public only once it is printed or added
  here; the schema's version says which projection a row holds.
- The buyer of a "Daňový doklad" is visible to whoever the link reaches.

## Enforced by

- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > carries the printed rows, buyer included, and the viewer's facts`
- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkContent > carries no internal id: the document's, an item's, a catalog item's or a transaction's`
