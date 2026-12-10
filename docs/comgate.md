# Comgate

Comgate's CloudPOS REST API v2.0
(<https://apidoc.comgate.cz/en/api/rest-terminal/>, base URL
`https://payments.comgate.cz/v2.0`) drives a Comgate card terminal (the same
SwitchioPay terminals the ECR protocol drives) over HTTP: start a payment,
read its status, reverse it, close the terminal's batch, ask whether the
terminal is there. It is not an account kind of its own but the `comgate`
**protocol** of the `cardSwitchio` card account, beside `ecr` (SwitchioPay on
the same Android device, intents only). Payments, reversals and closures land
in the same tables as SwitchioPay's.

Decisions: [`docs/decisions/comgate/`](decisions/comgate/). Plan:
`docs/plans/comgate-terminal.md`.

## Only Finito's APK

Comgate answers no CORS preflight, so no browser can call it: neither
Payky nor Finito's PWA drives the protocol (`comgate/0001`). Finito's APK
reaches it from any device of the account, the terminal being somewhere else
on the counter; `useComgateReachable`
(`apps/native-app/src/hooks/use-comgate-reachable.ts`) says where, and
never in a demo account. Payky never launches SwitchioPay for a `comgate`
account and says Finito takes its payments. The terminal's IP whitelist on
Comgate's side takes wildcards, so no proxy is needed; a proxy would also
hold a terminal's login.

## Auth

Every call is HTTP Basic `login:secret`: the terminal's "Terminal ID" and
"Password" from the Comgate portal, saved on the account row
(`comgateLogin`, `comgateSecret`) and synced end-to-end encrypted, as Qerko's
key is. One terminal per account. The secret never reaches a log or an
error. Every answer carries `code` (0 is success) and `message`; a non-zero
code is a `ComgateResultError` whatever the HTTP status.

## Pieces

| What | Where |
| --- | --- |
| HTTP client (config dep + Tasks), 30 s timeout | `packages/core/src/integrations/comgate/comgate-terminal-client.ts` |
| Fake terminal for tests, the demo and e2e | `packages/core/src/integrations/comgate/fake-comgate-terminal.ts` |
| Protocol and login on `accountCardSwitchio` (`setCardSwitchioProtocol`, `setCardSwitchioComgateCredentials`) | `modules/account/` |
| `paymentCardSwitchio.comgateTransId`, `failureReason`, the attempt's `protocol` | `modules/payment/payment.ts` |
| Send, poll and settle a payment | `modules/payment/payment-comgate-actions.ts` |
| Reversal (`cardSwitchioRefundAttempt.comgateTransId`) | `modules/refund/refund-comgate-actions.ts` |
| Closure (`closeComgateCardTerminal`, `cardSwitchioClosure.terminalId`) | `modules/card-switchio-closure/` |
| Background polling (`comgateBackgroundJobs`) | `background-jobs/jobs/comgate-terminal-sync-job.ts` |
| Settings: protocol, login, "Verify connection" | `apps/native-app/src/features/settings/payment-accounts/card-switchio-settings-page.tsx` |
| The card tab on the payment screen | `apps/native-app/src/features/payment-wait/payment-wait-comgate-tab.tsx` |
| The terminal's closure | `apps/native-app/src/features/settings/card-closure/card-closure-page.tsx` |

`EXPO_PUBLIC_PAYKY_COMGATE_BASE_URL` replaces the base URL; only the e2e
builds set it (the mock server, below).

## A payment

`payPaymentWithComgateCard` first asks `GET terminal.json`: `OFFLINE` or
`BUSY` refuses before anything is written (`comgate/0004`), `UNKNOWN` goes
ahead. It then writes the attempt unresolved on the payment's row and sends
`POST terminalPayment.json` with the total (tip included) as `price`, the
tip, the currency (CZK or EUR only) and the payment's variable symbol as
`refId`. Comgate's `transId` goes on the row as `comgateTransId`. The card
tab, while open, and the background job on every device poll
`GET terminalPayment/transId/{transId}.json` through
`syncComgateCardPayment` (`comgate/0005`):

| Comgate says | Finito does |
| --- | --- |
| `PENDING`, `AUTHORIZED` | nothing; the tab says the terminal waits for the card and offers no sending it again |
| `PAID` | records the money on the attempt's account, with `cardNumber` as the masked card and the login as `terminalId`, once however many devices read it; a newer attempt still open keeps its fields |
| `CANCELLED` | settles the attempt with `paymentErrorReason` as `failureReason`, which every device shows; the payment stays pending |
| no answer to `POST`, an unreadable one, any 5xx, codes 1100, 1200, 1399, 1500 | an unknown outcome (below), `isComgateUnknownOutcome` |
| 503 with 1500 "Terminal busy" or "Terminal not connected" (`comgateTerminalRefusal`) | charged nothing: the attempt settles and the tab says the terminal is still busy or offline. Comgate names a `transId` already `CANCELLED`, which Finito does not keep |
| any other code under a 4xx (1107, 1301, 1309, 1310, 1400, ...), a refused login | charged nothing: the attempt settles |

A refused login is a 401, or a 403 saying "Unauthorized access!"; Comgate
answers other refusals with a 403 too (a reversal's "Invalid payment status
for storno."), which are read by their code.

The settlement and the reversal follow the protocol the payment went
through, whatever the account says now, under the login of the attempt's
account (`comgate/0002`). Each attempt writes its `protocol` on the row, so
SwitchioPay is never asked about a Comgate attempt, and the payment screen
shows an open attempt's tab by it. A reversal needs an attempt Comgate
charged: `comgateTransId` with `approvedAt`.

### An unknown outcome

`POST terminalPayment` has no idempotency key, and Comgate offers no search
by `refId`. A lost answer leaves the attempt unresolved with no
`comgateTransId` (`comgate/0003`): the tab names the reference to look up in
the Comgate portal, sending it again asks staff to confirm they checked
(`retryUnresolved`), canceling the payment needs `confirmUnresolved`, and
where the account allows it staff confirm the payment by hand
(`payment/0035`).

## A reversal

A Comgate payment goes back to the card only whole, goods and tip, as
`DELETE terminalPayment/transId/{transId}.json`, until the terminal's
closing (`comgate/0006`); a part, the tip alone, or a payment partly
refunded already go back in cash or outside the app. The attempt is a
`cardSwitchioRefundAttempt` of kind `reversal`, written `pending` first, and
must name the terminal that took the payment (`ComgateTerminalChanged`
otherwise).

| Comgate says | Finito does |
| --- | --- |
| 0 | records the refund (goods and tip apart, refund/0011) |
| 1400 | reads the payment: already `reversed` is recorded, an unreadable status leaves it `unknown`; otherwise fails as `notReversible` (most likely after the closing) |
| 503 with 1500 "Terminal busy" or "Terminal not connected" | reversed nothing: the attempt is deleted and the screen says to try again once the terminal is free |
| any other 1500, no answer, unreadable, 5xx, 1100, 1200, 1399 | `unknown`: settled once the payment's status says `reversed`, by the payment detail on a tap or by the job; never read as failed |
| anything else | fails as `declined` |

Comgate's `terminalRefund` (a refund to a card presented again, after the
closing) is left for a second version.

## The closure

`POST terminalClosing.json` closes the terminal's batch (`comgate/0007`). The
closure belongs to the terminal, not to a device: any device that reaches
Comgate runs it, the screen follows the account's current protocol and
login, and the row is recorded under the login as `terminalId`, with an id
derived from the login and `batchNumber`, so the same answer recorded twice
is one row. Of `batchData` only the account's currency is kept; there is no
shift, adjustment or terminal time. A 503 (code 1500: "Terminal busy",
"Terminal not connected", "Closing unfinished", "Provider unavailable")
writes nothing and says to try again later; no answer, an unreadable one or
another server error stays on screen as an unknown outcome to check in the
portal. Nothing is retried by itself. A reversal still open blocks every
other refund of its payment, in cash or outside too, in both apps.

## The background job

`createComgateTerminalSyncJob`, alone in `comgateBackgroundJobs`, polls every
payment attempt with a `comgateTransId` that is still unsettled and every
reversal `pending` or `unknown`: first after a second, then at doubling
intervals up to a minute, at once when the device comes back online. Only
Finito's APK mounts it (`ComgateBackgroundJobs` in
`apps/native-app/src/components/app/app-background-jobs.tsx`), never in a
demo account.

## The fake and e2e

`createFakeComgateTerminal()` is an in-memory terminal behind a `fetch`.
Any Basic login is accepted (none is Comgate's 403 "Unauthorized access!"),
its refusals answer with Comgate's statuses and messages, and like Comgate's simulator
the amount decides the outcome (`fakeComgateAmounts`, tip included):

| `price` | Outcome |
| --- | --- |
| 13.00 | `CANCELLED`, "Declined", at its first status read |
| 14.00 | stays `PENDING` |
| 15.00 | created, but the answer to `POST` is lost (the fetch throws) |
| 16.00 | paid; its reversal goes through but answers 1500 |
| anything else | `PENDING`, then `PAID` at its first status read |

`setTerminalStatus` makes it `OFFLINE`, `BUSY` or `UNKNOWN`; a payment, a
reversal and a closure then answer 503 "Terminal busy" or "Terminal not
connected".

The native e2e mock server serves it under `/comgate/`
(`apps/native-app/e2e/scripts/mocks/comgate.ts`, one terminal per login, a
login containing `BUSY` busy, a lost answer as a 504), and an e2e build's
web export reaches it as the APK does (`platformReachesComgate`). The flows
are `apps/native-app/e2e/flows/comgate/`.

## Testing against Comgate

Comgate has no public sandbox URL: testing runs on the production API with
a test terminal Comgate issues (ask developer@comgate.cz), whose Terminal ID
and Password go into the card settings. Its simulator decides the outcome by
the amount: <https://apidoc.comgate.cz/en/terminaly/simulator>. "Verify
connection" in the settings asks `GET terminal.json`.

Tried live on a production terminal (2026-12-02):

- `POST terminalPayment` answers at once (about 0.6 s), before the card.
- A wrong password is HTTP 403 `{"code":1400,"message":"Unauthorized access!"}`;
  an unknown `transId` is 404 with 1400 "Transaction not found"; a reversal
  of a payment not `PAID` is 403 with 1400 "Invalid payment status for
  storno.".
- A payment or a reversal sent while the terminal is busy is 503 with 1500
  "Terminal busy"; the payment's `transId` in it is `CANCELLED` at once,
  and a reversed payment stays `PAID`. The terminal stays `BUSY` for 15 to
  70 s after a payment or a reversal.
- `DELETE terminalPayment` answers in about 2.6 s; the payment is then
  `CANCELLED` with `reversed: true`.
- A payment cancelled on the terminal, or left until its two minutes run
  out, is `CANCELLED` with `paymentErrorReason` "PROVIDER_REPORT".

Still to try: "Terminal not connected" on a payment and a reversal (read as
a definite no by the closing's documentation only), an offline terminal and
a declined card.
