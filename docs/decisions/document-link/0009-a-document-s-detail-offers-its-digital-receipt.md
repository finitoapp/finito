# 0009 A document's detail offers its digital receipt

Status: accepted
Date: 2026-12-19

## Context

A document's digital receipt could be published on the Paid screen
(document-link/0007, 0008) and on its payment's detail, but not on the
document's own screen in Accounting (`/accounting/documents/[documentId]`,
navigation/0020), where an owner looking a document up for a customer who
asks for it later lands. The owner asked on 2026-12-19 for the document's
detail to publish it as the Paid screen does.

## Decision

- **The document's footer shows "Receipt to phone" beside its printout**,
  for any issued document, a correction too: "Print" (only where a receipt
  printer is set up), "Share PDF" ("Print or save PDF" in a browser) and
  "Receipt to phone", side by side.
- **As tiles**, icon over label, the Paid screen's look
  (document-link/0008): three labelled buttons side by side fit a phone's
  width only so. A tile's label may wrap to a second line before it is cut.
- **Published only at a press**, waiting for the EET answer as the
  printout does, and pressed again it gives the same link
  (document-link/0003, 0007).

## Alternatives considered

- **A full-width button under the paper**, as the payment's detail draws
  it: the owner wanted the ways of handing the document over together, in
  the footer that stays on screen.
- **Three ordinary buttons with shorter labels** ("Print", "PDF", "To
  phone"): a lower footer, but terser labels than the rest of the app.
- **The header's ⋯ menu**: the action a cashier looks for would hide
  behind a menu.

## Consequences

The same document can be published from three screens; each press
publishes the one link of that document (document-link/0002).

## Enforced by

- `apps/native-app/src/features/activity/document-detail-page.test.ts > offers the document's digital receipt in the footer beside its printout, as tiles, published only at a press (document-link/0009)`
- `apps/native-app/src/features/payment-wait/paid-document.test.ts > publishes the digital receipt only at a press, on the Paid screen also one made before its document was issued`
- `apps/native-app/src/features/shared/use-document-link.test.ts > publishes one receipt of a document pressed on two screens at once, and both show its link`
