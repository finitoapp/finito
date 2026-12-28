# 0023 The export says cash for a card corrected to cash

Status: accepted
Date: 2026-12-26

## Context

The accountant's list of documents (closing/0014) takes a document's way of
payment from its frozen content. A card corrected to cash (payment/0044), or
a bank transfer (payment/0046), keeps its document, which says how it was
confirmed. The list would then book the money where
it is not, and disagree with the sales export, which reads the money itself.

## Decision

The list and its summary by day, on the screen too (closing/0020), say
"hotově" for a sale document whose money is on the cash register now. Everything else about the document stays as it was issued.

## Alternatives considered

- **Say what the document says.** The correction exists so that the
  accountant's figures match the register.

## Consequences

- The list can name another way of payment than the printed document.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadAccountantExport > lists a $name corrected to cash as cash, though its document still says $frozen (payment/0044)`
