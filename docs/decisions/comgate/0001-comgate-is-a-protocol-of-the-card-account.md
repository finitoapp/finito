# 0001 Comgate is a protocol of the card account, driven only by Finito's native app

Status: accepted
Date: 2026-12-02

## Context

The `cardSwitchio` account drives its card terminal through ECR: an Android
intent to the SwitchioPay app on the same device. Comgate's CloudPOS REST API
(`packages/core/src/integrations/comgate/comgate-terminal-client.ts`) drives
the same terminals over HTTP from any device, authenticated with the
terminal's "Terminal ID" and "Password", in CZK and EUR only. Comgate answers
no CORS preflight, so a browser cannot call it. The plan is
`docs/plans/comgate-terminal.md`; [`docs/comgate.md`](../../comgate.md)
describes the integration as built.

## Decision

Comgate is a protocol of the card account, not an account kind of its own:
`accountCardSwitchio.protocol` is `ecr` or `comgate`, `null` meaning `ecr`,
and the terminal's login is `comgateLogin` and `comgateSecret` on the same
row. The account settings choose it (`setCardSwitchioProtocol`), which
refuses `comgate` for a currency other than CZK or EUR. A currency change
writes the new currency's account and carries the protocol and the login
over, falling back to `ecr` where Comgate cannot charge.

The login syncs with the account through Evolu, end-to-end encrypted, as
Qerko's key does (qerko/0001): one terminal per account, reached from every
device. It never reaches a log or an error.

Only Finito's native app drives the `comgate` protocol. Its PWA offers the
choice disabled, saying Comgate does not let a browser reach it. Payky never
launches SwitchioPay for a `comgate` account: `payPaymentWithSwitchioCard`
refuses it before writing anything, no payment offers the card for it, and
Payky's settings show the protocol read-only and say Finito takes those
payments. Payky names Finito there through `brandName(finitoBrand)` passed as
`{cardApp}`, never a literal name, as brand/0004 names Payky in Finito.

## Alternatives considered

- A `comgateTerminal` account kind beside `cardSwitchio`: the payments,
  refunds and closures it takes are the same card payments on the same
  terminal, and a second kind would duplicate every reader of them.
- A login per device, as Qerko's terminal choice is: one terminal per
  account covers the businesses this is for; a choice per device can come
  later.
- Reaching Comgate from the PWA through the service proxy: the IP whitelist
  takes wildcards, so the native app needs no proxy, and the proxy would
  hold a terminal's login.

## Consequences

Older apps and rows written before the column read `null` as `ecr` and keep
SwitchioPay. Only Finito's APK, outside a demo account, offers the card for a
`comgate` account: it passes `comgateReachable` wherever a payment's methods
are judged (payment/0017), as SwitchioPay's devices pass
`cardTerminalLinked`. A Finito PWA user cannot switch an account to Comgate.

## Enforced by

- `packages/core/src/modules/account/account-actions.test.ts > card terminal account (comgate/0001) > refuses the comgate protocol for a currency Comgate does not take`
- `packages/core/src/modules/account/account-actions.test.ts > card terminal account (comgate/0001) > saves the comgate protocol and the terminal's login for a CZK account`
- `packages/core/src/modules/account/account-actions.test.ts > card terminal account (comgate/0001) > moves the protocol and the Comgate login to the new currency's account`
- `packages/core/src/modules/account/account-actions.test.ts > card terminal account (comgate/0001) > falls back to ECR when the new currency is one Comgate does not take`
- `packages/core/src/modules/account/account-utils.test.ts > cardSwitchioProtocol > an account that never chose drives SwitchioPay`
- `packages/core/src/modules/account/account-utils.test.ts > derivePaymentMethodsOffered > never offers a card account on the comgate protocol through SwitchioPay`
- `packages/core/src/modules/account/account-utils.test.ts > derivePaymentMethodsOffered > offers a card account on the comgate protocol only where the device reaches Comgate`
- `packages/core/src/modules/payment/payment-comgate-actions.test.ts > card payment on a Comgate terminal > refuses before anything is written > an account on the ECR protocol`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > card payment attempts > never launches SwitchioPay for an account on the comgate protocol`
