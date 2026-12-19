# 0004 A sale or refund whose document waits is held back until it is issued

Status: superseded by closing/0021
Date: 2026-12-10

## Context

A closing's VAT must be the sum of its documents' VAT, and its entries name
the documents they come from. A document can wait: a missing rate, a buyer
above 10 000 Kč (tax-document/0016), a payment of part of a bill whose items
are not named (tax-document/0019), or it is due and about to be issued. A
payment can also hold two standing documents until staff cancels one
(tax-document/0002, tax-document/0018). The user decided (2026-12-10) that
such a sale is held back.

## Decision

On an account whose documents are on:

- a sale with no standing document whose document waits or is due
  (`derivePaymentDocumentState`) is held back, reason `documentWaits`;
- a sale with two standing documents is held back, reason `twoDocuments`;
- a refund whose corrective document is due (`deriveRefundCorrectionState`)
  is held back, reason `correctionWaits`;
- extra money of a held-back sale no closing holds is held back with it.

A held-back movement stays unclosed. The closing lists it with its reason
and money (`ClosingContent.heldBack`), and the first press after its
document is issued takes it, its moment and day of supply its own (`late`
when its moment lies before that closing's period). The sale's VAT and
amounts then come from its document; without documents they come from the
payment's lines as the statistics count them, goods no rate covers kept
under no rate.

## Alternatives considered

- **Close the sale and add the document later**: the closing's VAT would
  differ from its documents' and change after the export.

## Consequences

- A document that never comes keeps its sale out of every closing; the
  Closings tab lists it on top and the export lists it as unclosed.
- Which sales wait is read from the documents' own queries, which a screen
  may keep loaded; a stale answer holds a sale back one press longer or lets
  it in with its lines' VAT.
- Since `closing/0011` a sale whose document waits for staff's answer is
  held back too, reason `documentUndecided`, and a declined one is closed
  from its lines.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a sale waiting for its document is held back and enters the closing after it`
