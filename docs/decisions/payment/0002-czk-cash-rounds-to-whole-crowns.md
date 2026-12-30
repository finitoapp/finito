# 0002 CZK cash rounds to the whole crown, and that is the least accepted

Status: accepted
Date: 2026-09-28

## Context

A cash total is rounded to the nearest valid denomination (§ 3 odst. 1 písm.
c) of zákon č. 634/1992 Sb., o ochraně spotřebitele), which for CZK is the
whole crown. The seminar's example rounds 78.90 CZK paid in cash to 79 CZK
(GFŘ seminar for developers, slide 59). Payky has no cash rounding rule for
any other currency.

## Decision

A CZK charge rounds to the nearest whole crown, 50 haléř up, and the cash
received cannot be lower than that. Any other currency is prefilled with the
exact charge.

Narrowed by design/0023: nothing is prefilled. One press records the rounded
charge, in any other currency the exact one.

## Alternatives considered

Accepting any amount. Rounding to the nearest crown takes at most 49 haléř
off the charge, and anything lower is an underpayment this field must not
hide.

## Consequences

Staff can raise the amount when the customer leaves the change, never lower
it below the rounded charge. In Finito they can also change the tip before the
money comes (payment/0049).

## Enforced by

- `packages/core/src/modules/payment/payment-cash-utils.test.ts > roundCashAmount > rounds %i CZK minor units to %i`
- `packages/core/src/modules/payment/payment-cash-utils.test.ts > roundCashAmount > keeps any other currency exact`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > cash received > refuses less than the charge rounded to whole crowns`
