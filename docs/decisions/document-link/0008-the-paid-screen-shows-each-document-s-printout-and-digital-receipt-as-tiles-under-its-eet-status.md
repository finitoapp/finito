# 0008 The Paid screen shows each document's printout and digital receipt as tiles, under its EET status

Status: accepted
Date: 2026-12-18

## Context

document-link/0007 put each issued document's "Print" and "Receipt to
phone" on the Paid screen as two full-width buttons, one under the other,
replaced by a "Sending to EET…" line while the EET answer was awaited. The
Paid screen's redesign (design/0012) pins "Back to terminal" at the bottom
and leads with the amount and the change, which leaves the document block
less height. Swapping the buttons for a line also made the block jump when
EET answered, and once it had, the screen did not say whether EET confirmed
the sale or never answered.

## Decision

- **Per issued document, still only at a press.** Each document the payment
  issued keeps its own block, and the digital receipt is published only
  when the cashier presses it (document-link/0007, document-link/0003).
- **Two tiles side by side.** "Print" (only where a receipt printer is set
  up) and "Receipt to phone" are tiles of one row, icon over label; without
  a printer the receipt's tile takes the row.
- **The EET status in the block's header.** Beside the document's number:
  "Sending to EET…" with a spinner while the answer is awaited, "EET" with a
  check once confirmed, "EET pending" with a clock when the 10 s wait
  (eet/0023) ran out or EET answered with an error, plus a line under the
  tiles that the receipt can be handed over and the payment detail shows
  the status. While EET sends, both tiles stay in place but disabled, so
  the block does not jump when EET answers.

## Alternatives considered

- **Keeping the line in place of the buttons** (document-link/0007): the
  block jumps, and the screen loses the EET outcome once it is known.
- **"EET did not answer" for the pending state**: the same state also covers
  an EET error response, so the wording would not always be true.

## Consequences

- `DocumentLinkButton` takes a `tile` look for the Paid screen; the payment
  detail keeps the full-width button.
- `useDocumentEet` (app-shared) answers the document's EET state as it
  ticks; `useEetSending` reads it.

## Enforced by

- `apps/native-app/src/features/payment-wait/paid-document.test.ts > offers each issued document's printout and digital receipt as tiles side by side, under its EET status`
- `apps/native-app/src/features/payment-wait/paid-document.test.ts > publishes the digital receipt only at a press, on the Paid screen also one made before its document was issued`
- `apps/native-app/src/features/shared/use-document-link.test.ts > publishes one receipt of a document pressed on two screens at once, and both show its link`
