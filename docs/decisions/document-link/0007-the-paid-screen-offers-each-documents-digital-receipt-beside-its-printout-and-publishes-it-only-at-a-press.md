# 0007 The Paid screen offers each document's digital receipt beside its printout, and publishes it only at a press

Status: superseded by document-link/0008
Date: 2026-12-18

## Context

The digital receipt (document-link/0001) sat only in Finito's payment
detail, at the end of each issued document. The customer asks for it at
the till, right after paying, while the cashier is on the Paid screen,
which offered only the printout and only where a receipt printer is set
up. A till without a printer offered nothing for the document there, and
reaching the receipt meant leaving checkout for the payment detail.

## Decision

- **On the Paid screen, per issued document.** Each document the payment
  issued gets one block under the screen's own buttons: its number, then
  "Print" (only where a receipt printer is set up) and "Receipt to phone"
  under it, each the full width and with its icon (a printer, a QR code).
  The label says where the receipt goes, since "Digital receipt" alone did
  not say what a press does; the dialog it opens keeps that title.
- **Waiting for EET as one line.** While the document's sale waits for its
  EET answer (eet/0023), the block shows "Sending to EET…" as a muted line
  in place of the buttons, instead of two disabled buttons saying the same.
- **Only at a press.** The Paid screen publishes nothing by itself: the
  receipt goes to the relays (document-link/0003) only when the cashier
  presses the button, as in the payment detail.
- The payment detail stays as it was, and Payky still gets none.

## Alternatives considered

- **Publishing every document as it is issued**, so the QR shows at once:
  every document would go to the relays, also those no customer asked for,
  and each publish costs the relays' storage.
- **Leaving it in the payment detail only**: the cashier leaves checkout
  for the one moment the customer asks for it.

## Consequences

- The button and its dialog move to `features/shared`, which both screens
  import.
- A till with a printer shows two buttons per document; a payment with two
  documents shows two blocks.
- The Paid screen stays mounted under the payment detail it opens, so the
  same document can be pressed on both. A publish running for a document is
  shared by every press of it, on either screen, so the second press waits
  for the first instead of deleting its owner registration before a relay
  confirmed (document-link/0003).

## Enforced by

- `apps/native-app/src/features/payment-wait/paid-document.test.ts > offers each issued document's digital receipt on the Paid screen, with a printer or without`
- `apps/native-app/src/features/payment-wait/paid-document.test.ts > publishes the digital receipt only at a press, never by itself`
- `apps/native-app/src/features/shared/use-document-link.test.ts > publishes one receipt of a document pressed on two screens at once, and both show its link`
