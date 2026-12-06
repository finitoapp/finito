# 0013 An account transaction's fee is derived, not stored

Status: accepted
Date: 2026-12-06

## Context

Finito's account transaction detail showed what moved, but not the fee a
bitcoin movement paid. A movement records one amount: an outgoing Spark
payment's is what left the wallet, fee included (`valueSentByWallet`). Only
an on-chain exit keeps its fee (`accountTransactionOnchain.feeSats`). The
withdrawal detail already works the rest out as what left less what the
recipient got (withdraw/0003).

The parts to work it out are recorded for every bitcoin movement Finito
makes or receives: the withdrawal's `amountSats`, and the Lightning invoice
with the amount it asked for. Card, bank, Qerko and cash movements carry no
fee in what their sources report.

## Decision

The fee is worked out when the detail is shown, by
`deriveAccountTransactionFee`, from the first that knows it: an on-chain
exit's `feeSats`; else, for a withdrawal, what left beyond its amount; else
the gap between the movement and its Lightning invoice, beyond it for an
outgoing payment and short of it for an incoming one. Nothing is shown when
none of them knows it, the movement is not in bitcoin, or the fee is zero.

## Alternatives considered

- A `feeSats` column written by the sync jobs from the Spark SDK's
  `userRequest.fee`: it would also cover a payment another wallet on the
  same seed sent to an amountless invoice, but it needs a schema change and
  leaves every movement recorded before it without a fee.

## Consequences

- The fee of a Spark payment another wallet sent to an amountless invoice
  stays unknown.
- A Cashu token's input fee (cashu/0009) is not shown yet: its face value
  sits in Linky's tables, which only `modules/cashu` may read.

## Enforced by

- `packages/core/src/modules/account-transaction/account-transaction-utils.test.ts > deriveAccountTransactionFee > an on-chain exit pays its recorded fee`
- `packages/core/src/modules/account-transaction/account-transaction-utils.test.ts > deriveAccountTransactionFee > a withdrawal pays what left beyond its amount`
- `packages/core/src/modules/account-transaction/account-transaction-utils.test.ts > deriveAccountTransactionFee > an outgoing Lightning payment pays what left beyond its invoice`
- `packages/core/src/modules/account-transaction/account-transaction-utils.test.ts > deriveAccountTransactionFee > an incoming Lightning payment pays what its invoice asked beyond what arrived`
- `packages/core/src/modules/account-transaction/account-transaction-utils.test.ts > deriveAccountTransactionFee > is unknown when %s`
