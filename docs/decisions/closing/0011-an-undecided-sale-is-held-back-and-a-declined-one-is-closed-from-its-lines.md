# 0011 An undecided sale is held back, and a declined one is closed from its lines

Status: superseded by closing/0021
Date: 2026-12-16

## Context

Since `tax-document/0027` a paid payment may wait for staff's answer
whether it gets a document (`undecided`), or get none (`declined`). A
closing's VAT is the sum of its documents' VAT (`closing/0004`), and a
payment without a document still counts in revenue and the cash count
(the product owner, 2026-12-16).

## Decision

- A sale with no standing document whose document is `undecided` is held
  back, reason `documentUndecided`, like `documentWaits`
  (`documentHolds`).
- A sale whose document is `declined` is closed from the payment's lines,
  as a sale on an account without documents is.

## Alternatives considered

- **Close an undecided sale from its lines.** A later "yes" would issue a
  document whose VAT the closing never held.

## Consequences

- A question nobody answers keeps its sale out of every closing, listed on
  top as `closing/0004`'s waits are.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > a sale whose document staff has not decided on is held back, and enters from its lines once staff declines it`
