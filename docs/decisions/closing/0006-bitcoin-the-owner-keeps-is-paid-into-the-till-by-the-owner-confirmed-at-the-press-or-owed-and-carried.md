# 0006 Bitcoin the owner keeps is paid into the till by the owner, confirmed at the press or owed and carried

Status: superseded by closing/0021
Date: 2026-12-10

## Context

Bitcoin the business holds is an asset of its own kind to book and value.
The user decided (2026-12-10) on a setting that gives the bitcoin received
to the owner, who puts the same amount of cash into the till, so the
business never holds coins. The legal form is the accountant's to confirm.

## Decision

- **The setting.** `closingSettings.bitcoinOwner`, `business` or `owner`;
  none reads as the business's. `setClosingBitcoinOwner` writes it, and
  each closing freezes it, as it freezes `tipOwner`.
- **The sale stays a bitcoin sale.** Nothing relabels its method.
- **The deposit.** With the setting `owner`, a closing's owner's deposit
  per currency is the money of its bitcoin parts (Spark, Cashu, Lightning
  address, on-chain; refunds and corrections net), and what earlier
  closings left owed (`carried`).
- **Confirmed or owed.** The press takes `ownerDepositConfirmed`.
  Confirmed, the deposit is cash in and the closing's cash movement
  includes it. Unconfirmed, it is recorded as owed by the owner, not as
  cash, and the next closing carries it until a press confirms it.

## Alternatives considered

- **Coins kept by the business**: the default; it needs the inventory
  record and the year-end valuation the export gives for it.

## Consequences

- A confirmed deposit settles everything owed so far; nothing is
  confirmed in part.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the owner's deposit for bitcoin stays owed until confirmed and is carried`
