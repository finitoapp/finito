# EET reporting

How a received payment becomes an EET 2.0 sale (`tržba`), gets delivered,
how a refund reverses it, and what each state and edge case means. Read it before changing
`packages/core/src/modules/eet/*`, `eet-reporting-job.ts`, or
`packages/core/src/integrations/eet/*`. The decisions behind it, with the tests that
hold them, are recorded in [`decisions/eet/`](decisions/eet/), with the cash
and refund ones in [`decisions/payment/`](decisions/payment/) and
[`decisions/refund/`](decisions/refund/).

## Moving parts

| Piece | File | Role |
|---|---|---|
| `eetSettings` (one row, fixed id) | `modules/eet/eet.ts` | `enabledAt`, `environment`, `establishmentId`, `certificateId`, `tipOwner` |
| `eetCertificate` | same | EIC, validity, DER cert + **PKCS#8 private key** (base64), `isTestCertificate` |
| `eetSale` (id = `eetSale:<paymentId>:<accountTransactionId>`, `eetSale:<paymentId>` on a sale created before sales recorded their settlement, or `eetSale:<paymentId>:extra:<extraFrom>` for extra money an earlier version reported) | same | Frozen snapshot of what is reported + last attempt bookkeeping. `extraFrom` is `null` on a payment's sale |
| `eetSaleConfirmation` (same id as sale) | same | FIK/`pok`, `receivedAt`, `isTest`, warnings. Its existence = confirmed |
| `eetReversal` (id = `eetReversal:<refundId>`) | same | Frozen snapshot of the negative sale one refund reports + last attempt bookkeeping |
| `eetReversalConfirmation` (same id as reversal) | same | Same as `eetSaleConfirmation`, for a reversal |
| `eetAttempt` (under the EET log owner) | same; `eet-attempt-actions.ts` writes it, `eet-attempt-queries.ts` reads it | One row per request sent to EET, its request and response XML included (see "Request log") |
| Reporting job | `background-jobs/jobs/eet-reporting-job.ts` | Creates sales, delivers them, backs off |
| Client | `integrations/eet/eet-client.ts` | Signs + submits via `@finitoapp/eet-client`, maps errors to `retry`/`rejected` |
| Response verifier | `integrations/eet/eet-response-verifier.ts` | Checks the response signature |
| Playground certs proxy | `apps/web-app/api/eet/playground-certificates.ts` | Downloads the official test-cert ZIP from eet.gov.cz, returns `.p12` + password |

All tables live in the **app** Evolu database, so settings, the certificate
with its private key, and every sale sync to all devices of the account
(end-to-end encrypted by Evolu). The request log is the exception: it lives
under an owner of its own, synced only while the account switches it on.

## Setup

1. **Certificate.** Either upload a `.p12` + password (`isTestCertificate: false`)
   or pick one of the official playground certificates (`isTestCertificate: true`).
   The file is rejected if the password is wrong, it has no private key, the
   CN is not an EIC (`CZ` + 8–10 digits), or it is expired / not yet valid.
   Storing a new certificate soft-deletes the previous one.
2. **Establishment id** (`id_jednotky`, 1–9 digits, no leading zero).
3. **Environment** — resolved by `resolveEetEnvironment`:

   | Build has `VITE_PAYKY_EET_PRODUCTION_URL` | Test certificate | Result |
   |---|---|---|
   | no | any | `playground` |
   | yes | yes | `playground` |
   | yes | no | stored `environment`, default `production` |

   `selectEetEnvironment("production")` refuses without a production URL or
   with a test certificate. Finito's `EXPO_PUBLIC_PAYKY_EET_PRODUCTION_URL`
   defaults to EET's production endpoint, so every Finito build has one;
   Payky's web build has it only where its deployment sets it.
4. **Enable.** `enableEet` requires a non-expired certificate and an
   establishment id, then sets `enabledAt = now`. Disabling sets it to `null`.
   While enabled in `playground`, the terminal shows the sandbox banner and
   the payment-wait screen says so.
5. **Tip owner** — `business` (default): tip is part of the reported sale;
   `employees`: tip is subtracted (`calculatePaymentBaseAmount`). In cash
   with a tip, the tip is what the cash received brought above the goods
   rounded to whole crowns (`deriveReceivedTipAmount`).

Payky's settings page also has a test card: a verification message (`overovaci`
mode, anywhere) or a real 1.00 CZK test sale (playground only). Neither writes
an `eetSale`; both are kept in the request log.

### Finito's EET page

Payky's settings page sets the rows above directly. Finito's Settings → EET
(`apps/native-app/src/features/settings/eet/`) is one page, the setup and the
overview at once, drawn from what is stored (eet/0034):

- **One status block** at the head of the first card, the most urgent state
  first (eet/0028, `deriveEetOverviewStatus`): an expired certificate, sales EET has not
  confirmed (`/settings/eet/sales` lists every sale and reversal with what
  each sent and got back, eet/0033; the block opens it on the waiting ones
  and a row of the page on all), a failed verification with its one fix
  (`deriveEetVerificationFailure`, read from the EET log by
  `latestEetVerificationQuery`), the sandbox, a certificate expiring within
  21 days; otherwise that all is ready, reporting (from which day, before
  production opens, eet/0018) or set up to be switched on, and before setup
  what is missing.
- **The switch**, which takes a press while `findEetConfigurationGaps` names a
  gap, flips back and names it in a toast; before production opens, under
  another status, it says from when sales go out (eet/0018). Switching on
  never waits: the verification message goes out right after it
  (`useSendEetVerification`), and again after the certificate or the number
  changes while reporting is on and after going live.
- **The connection test**, a verification message to where the sales go, which
  writes no `eetSale`. The page shows the test run on that visit, or the log's
  latest answered verification when that is newer, and only while it checked
  what is stored now (`isCurrentEetVerification`: DIČ, number, certificate,
  environment). The status block says what to do about a failure, and about a
  missing answer only after a test run on that visit; the row links the
  message in the log.
- **A row that not every payment is reported**, naming the methods, while the
  EET policy is not "always" for all of them or some get no document
  (`methodGroupsLeftOutOfEet`); it opens Advanced or the receipts. With every
  payment left out the status block says that nothing is reported.
- **The establishment number** edited in its row; one unlike DIS+'s (at least
  two digits, the last 1–4) only warns (eet/0015).
- **The certificate's row** opens `/settings/eet/certificate`: from this
  phone (the downloaded file, a paste button for the password, cleared from
  the clipboard once stored) or from another device over the account
  transfer's ephemeral session under the `eet-cert` purpose
  (`/settings/eet/certificate/other-device`, eet/0016,
  `eet-certificate-transfer.ts`). What was read is shown before it is
  stored. A one-tap trial stores the first official test certificate,
  establishment `11`, the playground, and reporting on; it is not offered
  over the merchant's own valid certificate. Saving the merchant's own
  certificate in the sandbox goes live (`storeOwnEetCertificate`), and the
  page then asks once for the number from MOJE daně (`?check=unit`).
- Once the number and the certificate are stored, **whose the tips are**, and
  rows to every sale for EET and to "Advanced" (`/settings/eet/advanced`: the
  EET policy per payment-method group, the environment with the official test
  certificates and a real 1.00 CZK test sale in the trial, the day production
  starts while it is ahead, and the request log). The heading over the number
  and the certificate links the help (`/settings/eet/help`), which carries
  the portal guidance: logging in to MOJE daně, the establishment, generating
  the certificate with the e-mail warning and a label to paste
  (`suggestEetCertificateLabel`), the transfer, the trial, and whether one
  has to report.

`eet-certificate-expiry-job.ts` raises the `eetCertificateExpiring`
notification while reporting is on and the merchant's certificate is within
the 21-day warning or expired, so the warning reaches a merchant who never
opens these settings; its link opens the certificate's screen. Automatic
renewal through the CA EET API is the next step
(docs/plans/eet-onboarding-wizard.md).

## Which payments get reported

EET reports documents (eet/0019). `eetPaymentsToReportQuery` selects the
candidates, a payment of any device when **all** hold:

- EET is enabled (`enabledAt !== null`),
- it has an active reconciliation claim, and the **first** claim's
  `claimedAt >= enabledAt`,
- no `eetSale` exists for it yet.

The job then creates a sale only for a candidate that `eetReportsPayment`
accepts, both of:

- **it gets a document** (`paymentDocumentDecision`, tax-document/0027):
  documents are on and the payment counts as paid since their moment, in
  CZK, and it holds a standing document already, or its group's document
  policy in force at its settlement is "always", or it has none
  (tax-document/0039), or staff answered
  `issue: "yes"`;
- **EET reports it** (`eetDecision`): its group's EET policy in force at
  its settlement is "always", or it has none (eet/0032), or staff answered `eet: "yes"`.

Both policies are append-only `methodPolicyChange` rows (`subject`
"document" or "eet"); the one in force is the group's change with the
latest `effectiveFrom` at or before the settlement, so a policy saved later
never changes a payment's decision.

The group is that of the claim that settled the payment (`methodGroupOfKind`).
EET waits for the decision, not for the issued document: a document still
waiting for a buyer or a rate does not hold the sale back. It waits for the
document's **number** (eet/0022): the device that owns the document
reserves it once the decision is known and the payment counts as paid
(`taxDocumentReservation`, tax-document/0031), and a candidate without a
reservation is skipped until one syncs. The reservation is written with
staff's yes, by the issuing job, or with the document itself; a payment
whose money covered no goods (`broughtNoGoods`) gets no document, so no
sale. An owner device that never reserves leaves the sale waiting until
staff issues the document on another device (tax-document/0013), which
reserves from its own series; the 10-minute takeover reserves nothing.
An undecided
payment stays a candidate and is reported when the answer arrives, with its
settlement's date; a declined one, one whose group EET skips, and every
payment while documents are off get no sale. Switching EET on with
documents off is allowed and only warns (`methodGroupsLeftOutOfEet`, eet/0021).

Payment status is otherwise ignored: a canceled payment that still got a
claim staff confirmed is reported (money arrived). The method of the first
claim is stored in `eetSale.method` but not sent.

## Recording device and takeover

Every sale and reversal has a **recording device**, stored as its `deviceId`:

| Record | Recording device |
|---|---|
| Sale | the first claim's `deviceId`: the device where staff confirmed cash or matched a transfer by hand, or whose card terminal approved the card |
| Sale whose claim names no device (FIO, Spark matched it) | `payment.deviceId`, the device that showed the QR code or invoice |
| Extra money sale (recorded by an earlier version) | the same rule, applied to the payment's latest claim |
| Reversal | `refund.deviceId` |

A payment or refund without any device is never reported. The record's
**start time** is its `saleAt`; for creating a sale that waited for staff's
answer, the later of the settlement and the answer's `givenAt`
(`getEetSaleStartsAt`, eet/0019); and for a reversal the later of the refund
and the latest confirmation of the payment's supported sales
(`getEetReversalStartsAt`), since a reversal cannot be sent earlier.

For the first 10 minutes after the start time (`EET_PRIORITY_PERIOD_MS`),
only the recording device's job creates and delivers the record. After that, the
job on **every** device of the account creates it if it is missing and
delivers it until confirmed. Whoever creates or sends it, the body stays the
recording device's: `id_pokl` is its cash-register id, so EET sees a
takeover as a resend of the same sale. The job sets one timer for the
earliest takeover still ahead, because no data change marks that moment.

`prvni_zaslani` (`firstSubmission`) is `true` only when all hold
(`isEetFirstSending`):

- the record has no attempt yet (`attemptStartedAt` and `lastAttemptAt` are
  both `null`),
- the sender is the recording device,
- the attempt starts within 5 minutes of the start time.

Everything else is sent as a repeat. The gap between the last possible first
sending (5 min) and the earliest takeover (10 min) absorbs device clocks
that disagree and a request still in flight. The mark therefore errs only
toward "repeated": a first attempt made late (the app was off), or a takeover
of a record the recording device never sent. It is wrong toward "first" only
when a device clock is more than 5 minutes ahead of the recording device's.

## Sale creation — what gets frozen

`createEetSale` writes the row once and never rewrites the reported data:

| Field | Value |
|---|---|
| `amount` | what the first claim brought, capped at `payment.amount` (`calculateEetSettlementValue`), or the cash received when the first claim is the cash register, minus the tip when `tipOwner = employees`. In cash with a tip, the tip is what the cash received brought above the goods rounded to whole crowns |
| `saleAt` (`dat_trzby`) | first claim's `claimedAt` |
| `accountTransactionId` | the first claim's transaction, the settlement the sale reports. `null` on an extra money sale and on a sale created before it existed |
| `sequenceNumber` (`porad_cis`) | the number reserved for the payment's document, the earliest when two devices each reserved one (eet/0022), or for a document issued before reservations, that document's number; a sale created before reservations keeps the payment id it was created with. Never changed once the row exists: a resend is the same message, and the document adopts this number (tax-document/0032) |
| `cashRegisterId` (`id_pokl`) | first 20 chars of the recording device's id, so one register per device |
| `eic`, `establishmentId`, `environment` | current settings at creation time |
| `unsupportedReason` | `currency` if not CZK, `amount` if > 99 999 999.99 |
| `reportedTipAmount` | the tip the sale reports: the tip (in cash, the tip received) while tips belong to the business, `0` while they belong to employees and on every extra money sale. `null` on a sale created before it existed, read as `0` |

Later changes to settings (tip owner, environment, establishment) affect only
sales created afterwards — with one exception in "Manual retry" below.

## Delivery

The job subscribes to `eetCreationTriggerQuery`, which moves with every
claim, sale, sale confirmation, refund and document answer
(`taxDocumentInput`) written, with the settings and the EET policy, and with
the documents switch and the document policy, and then loads what is due to
be created: payments and refunds (see "Refunds and storno"). It also looks every 5
minutes, for an update synced with an older timestamp than the trigger
sees (eet/0013). It keeps the two delivery queries, for sales and for
reversals, subscribed. Its passes run through a keyed queue: one pass at a
time, with at most one pending `create` and one pending `deliver` pass:

- `eetSalesToDeliverQuery`: every device's sales that are supported,
  unconfirmed and whose `lastAttemptResult` is `null` or `retry`; the job
  sends its own at once and the others after their 10 minutes.
- Each delivery takes a Web Lock `eet-sale-<id>` (`ifAvailable`); if held,
  it is skipped as `EetSaleBusyError`.
- Signing always uses the **current** certificate, not the one active when the
  sale was created.
- Before the message leaves, the attempt is written as `attemptStartedAt` in
  its own batch. The outcome later sets `lastAttemptAt` to the same instant.
  An attempt that finds an `attemptStartedAt` with no `lastAttemptAt`, or a
  later one, inherits an attempt whose answer never arrived (the app closed
  mid-request) and sets `hadUnansweredAttempt`.
- `prvni_zaslani` follows "Recording device and takeover" above.

Outcome mapping (`eet-client.ts`):

| Situation | Outcome | `unanswered` |
|---|---|---|
| Accepted with FIK | `accepted` → writes `eetSaleConfirmation` | — |
| Network, timeout, HTTP, SOAP fault, bad XML, bad response schema | `retry` | yes |
| EET error code `-1` or `8` | `retry` | no |
| Build lacks production URL for a `production` sale | `retry` | no |
| Response signature invalid | `rejected` | **yes** |
| Any other EET error code, validation, too large, signer error, bad local data | `rejected` | no |

`unanswered: true` sets `hadUnansweredAttempt` (sticky, never cleared): EET
may have recorded the sale even though we got no usable answer.

Backoff for `retry`: 30 s · 2^(n−1), capped at 15 min, **no attempt limit**.
The backoff lives in memory: an app restart or an `online` event retries
immediately, also when the event arrives while an attempt is in flight. `rejected` sales are never retried automatically.

## Sale status

`deriveEetSaleStatus`, first match wins:

| Status | Condition |
|---|---|
| `testConfirmed` | confirmation exists and (`isTest` or sale env is `playground`) |
| `confirmed` | confirmation exists |
| `unsupported` | `unsupportedReason !== null` — never sent |
| `rejected` | `lastAttemptResult = rejected` |
| `pending` | everything else (not tried yet, or waiting for retry) |

**Overdue**: `pending` or `rejected` more than 48 h after `saleAt`. Shown as
a badge suffix and a warning on the payment detail.

Status is shown on the payment detail (with the amount sent, FIK, warnings,
last error, technical ids), per payment on the bill detail, and all
unconfirmed sales of the account are listed in Settings → EET.

## Manual retry

Payment detail offers **Retry** for `pending` and `rejected`. `retryEetSale`:

- If the last attempt was rejected, none went unanswered or was cut off,
  there is no FIK, and the current settings have a different EIC or
  establishment id, it first
  rewrites those two fields on the sale — EET never saw the sale, so fixing
  a typo is safe. Otherwise the frozen data stays.
- Then delivers exactly as the job does (same lock, same outcome recording).

Retry works from the recording device at any time, and from any other
device once the record has an attempt or its 10 minutes are over. Until then
the other device shows until when it waits for the recording device. An
attempt already made means the recording device's next message is a repeat
anyway, so a retry from elsewhere cannot make a first-sending mark wrong.

## Extra money

A payment's sale reports what its first claim brought, as the device
creating the sale sees the claims, capped at `payment.amount`. Its **extra
money** is everything its claims bring beyond that: the rest of a payment
the first claim paid only in part, and any money above `payment.amount`.
Extra money is not reported (eet/0020): it gets no document, so it gets no
sale. Two devices that settle one payment while cut off from sync still
each create a sale for their own settlement.

Earlier versions reported extra money as **extra money sales**
(`extraFrom` set, superseded eet/0012). Those stay: they are delivered until
confirmed, shown as before, and count towards what a refund may reverse.
The code keeps "excess" for money above `payment.amount` only
(`calculatePaymentExcess`), which the refund limit uses.

## The code a tax document shows

A payment can have several sales: one per settlement two devices each
reported, and the extra money sales of earlier versions. Its tax document
([`decisions/tax-document/`](decisions/tax-document/)) is issued for one
settlement and names that settlement's transaction in its frozen content.
The document shows one POK, below its last row: the code of the sale with
no `extraFrom` whose `accountTransactionId` is the document's settlement,
once EET confirmed it (`saleDocumentEet`); a corrective document shows its
refund's reversal's (`correctionEet`).

- Whether a document shows its code at all is the account's
  `documentShowsEetCode` (tax-document/0036), off unless Finito's Receipts
  switch it on, and read whenever the document is drawn. While it is off a
  document has no EET row, its print waits for nothing, and a digital
  receipt sent then carries no code (document-link/0010). Everything below
  holds while it is on.
- A document is never issued later for the code. It is issued without one
  and shows the code as soon as the sale is confirmed, with nothing else
  changed.
- Its print and its PDF wait for the code (tax-document/0036, `documentEet`): the
  presses say "Sending to EET…" until the POK comes or EET is out — the
  last attempt failed or was rejected, an attempt went unanswered, or
  10 s (`EET_PRINT_WAIT_MS`) passed since the document's `createdAt` or
  since this device first showed it, whichever was earlier
  (`documentEetSeenAt`), so a clock another device pushed ahead never holds
  a press longer — and enable themselves then. A document printed while EET is out prints
  "EET: čeká na potvrzení" where "EET POK" goes; a later copy prints the
  code. A rejected sale does not hold the print.
- While the payment has no sale yet, the document waits only when EET is to
  report the payment (`paymentEetDue`, as the EET job decides it); a
  corrective document waits while its payment has a sale EET is sent. A
  sale never sent (`unsupportedReason`) and a cancellation print at once,
  with no EET row.
- An extra money sale's code is never shown, and neither is the code of a
  sale that reports another transaction, also when an earlier claim of the
  payment syncs after the document was issued.
- A sale that names no transaction shows no code on a document.
- A payment its first claim paid only in part shows no code at all: the
  sale reports the first claim, the document is issued for the claim that
  covered the goods, which no sale reports. The code is
  voluntary on a document, so the document is whole without it.
- The sale's pořadové číslo is the document's number, reserved before the
  document is issued (eet/0022, tax-document/0031), so the sale goes out
  while the document still waits for its buyer, a rate or its items. A
  replacement for a buyer (tax-document/0022) keeps the receipt's sale and
  number.
- A document is issued under the reservation whose number its sale went out
  under, when the sale is visible, else under the earliest unused one
  (tax-document/0032). A document whose number still differs from its
  sale's — a device issued it before the reservation the sale was sent under
  reached it — shows no POK, and the payment detail names both numbers for
  the merchant to settle outside the app; nothing fixes it by itself.
- Two devices that issue one payment's document under one reservation, cut
  off from each other, leave two rows with the same number and the sale's
  one POK. Cancelling the later one (tax-document/0018, 0032) sends EET
  nothing: a cancellation has no refund, so no reversal, and EET still holds
  the one sale both papers name.

Nothing here changes what EET is sent. A document's goods total can differ
from the amount of its sale, since the document keeps the change a guest
left and a transfer's surplus outside every base
([`tax-document/0038`](decisions/tax-document/)) while EET is sent the money
received ([`payment/0043`](decisions/payment/0043-cash-above-the-rounded-goods-is-always-the-tip.md),
[`eet/0020`](decisions/eet/0020-extra-money-is-not-reported.md)).

## Refunds and storno

A refund (`refundPayment` in `modules/refund`) returns goods for a paid
payment, as an amount or as items, and never its tip. The tip has its own
refund (`refundPaymentTip`), marked by `refund.isTip`. The payment stays paid
and its bill stays closed (see `bill-payment-states.md`). EET 2.0 has no
storno message: a reversal is a new sale with a negative amount and no link
to the original.

`eetRefundsToReverseQuery` selects a refund of any device when its payment
has a supported sale and no reversal exists for it yet. The
refund's device creates the reversal at once; other devices only after its
10 minutes, counted from the latest confirmation of the payment's supported
sales when that came after the refund. `createEetReversal` freezes:

| Field | Value |
|---|---|
| `amount` | the money the refund handed back: for a refund from the cash register the cash handed out (`refundCashRegister.handedAmount`, rounded to whole crowns, refund/0012), else, or for a cash refund an older version wrote without it, the refund amount (`deriveEetReversibleRefundAmount`). For a refund of goods all of it; for a tip refund (`refund.isTip`) all of it when the `reportedTipAmount` of the payment's sale (of one of them when two devices each created one) covers the tip refunded, else at most that reported tip. Both capped at what the payment's supported sales and extra money sales report together minus the payment's earlier supported reversals. A refund of goods first returns the goods money no sale reported (what the payment's settlements brought for goods, `deriveRefundableAmount`, less what its supported sales report without their reported tips): counted over all the payment's refunds of goods, only what they hand back beyond it is reversed (`deriveEetReversalAmount`, eet/0024). A tip refund of a sale that reports no tip gets no reversal. Stored positive, sent negated (`-250.00`) |
| `saleAt` (`dat_trzby`) | the refund's `refundedAt` |
| `sequenceNumber` (`porad_cis`) | the number reserved for the refund's corrective document (tax-document/0017); the reversal waits for it while that document is due and not issued, and while the payment's reserved document is not issued yet but the app will issue it and the refund issues corrections. A corrective document issued before reservations gives its own number. The refund id for a refund no corrective document follows (one that corrects nothing, one an older app recorded, one of a payment whose document waits for items the app cannot name) and for a refund of a sale with neither a reservation nor a document (eet/0022) |
| `cashRegisterId` (`id_pokl`) | the device that recorded the refund |
| `eic`, `establishmentId`, `environment` | current settings at creation time |
| `unsupportedReason` | `disabled` if EET is off or not set up, `environment` if the current environment is not the sale's, `taxpayer` if the current EIC is not the sale's |

`eetReversalsToDeliverQuery` holds a reversal back until every supported
sale of its payment has a confirmation, so EET never gets the reversal
first. Delivery then follows the sale's rules: Web Lock
`eet-reversal-<id>`, the same outcome mapping, backoff, status, overdue and
manual retry. Manual retry never rewrites a reversal's frozen data.

Each refund shows its reversal status on the payment detail, and Settings →
EET lists unconfirmed reversals next to unconfirmed sales.

## Request log

Every request sent to EET is kept for disputes with the tax office
(eet/0017): one `eetAttempt` row per request, under the account's EET log
owner (`deriveEetLogOwner`, `eet-log-owner.ts`, a `ShardOwner` on the pinned
path `["eet-log"]`). `submitEetAttempt` in `eet-attempt-actions.ts`, the one
writer, wraps `eetApi.submit` for `deliverEetSale`, `deliverEetReversal` (and
so both retries) and `sendEetTestMessage`:

1. The client hands the signed request to `onRequest` before it sends it, and
   the row is written then: everything sent, the sending device, `startedAt`
   and the request XML, no outcome yet.
2. Once `submit` returns, the same row gets `finishedAt`, the outcome, the
   error or the FIK and warnings, and the response XML. An attempt that
   failed before anything was sent (signer, refused receipt, no production
   URL) has its row created here, without XML.

A row still without an outcome is a request whose answer never came: the
app stopped while it waited. The XML is stored exactly as it went, up to
64 kB a message. A log write that fails is reported to the console and
changes nothing about the delivery (eet/0002).

| Column | Holds |
|---|---|
| `kind` | `sale` (an extra money sale too: its sale's `extraFrom` is set), `reversal`, `verification`, `testSale` |
| `saleId`, `reversalId`, `paymentId`, `refundId` | what it reports; a reversal names its sale and payment too |
| `deviceId` | the device that **sent** it, not the recording device |
| `amount`, `totalAmount` | minor units, negative for a reversal; `celk_trzba` as sent |
| `eic`, `establishmentId`, `cashRegisterId`, `sequenceNumber`, `saleAt`, `firstSubmission`, `environment`, `messageUuid` | the receipt and header as sent |
| `startedAt`, `finishedAt` | when the request left (or the attempt began, if nothing did) and when it ended |
| `outcome`, `unanswered`, `errorType`, `errorCode`, `errorMessage`, `globalTransactionId` | how it ended, as `eet-client.ts` maps it |
| `pok`, `receivedAt`, `isTest`, `warningsJson` | what EET confirmed |
| `requestXml`, `responseXml` | the messages, `null` when none went or came |

The owner syncs only while `eetSettings.logSyncEnabled` is on
(`saveEetLogSyncEnabled`, `isEetLogSyncEnabled`), for the whole account;
`null` is off. Off, each device keeps what it sent. Finito keeps the owner
synced through the account's backends while the switch is on and shows the
log; Payky writes it but never syncs it.

The lists (`eetAttemptsQuery`, `eetAttemptsByPaymentIdQuery`) and the
period's counts (`eetAttemptSummaryQuery`) never read the XML;
`eetAttemptByIdQuery` does, and `eetRecordAttemptsQuery` lists a sale's or a
reversal's attempts in order. `eetAttemptsExportQuery` and
`formatEetAttemptsCsv` (`eet-attempt-csv.ts`) export a period as CSV for
Czech Excel, the XML optional, named by `eetAttemptsCsvFileName`. Nothing
deletes a row yet.

### Finito's screens

Only Finito shows the log (`apps/native-app/src/features/settings/eet/`),
owner-only like the rest of EET:

- **Settings → EET** always has a row "EET request log" opening the log,
  with no count beside it, so the page does not read the log.
- **The log's screen** holds the account's switch "Sync the log between
  devices" (`EetLogSyncSwitch`), saved through `saveEetLogSyncEnabled`. Its
  copy says it syncs only this technical record, that sales and their FIK
  sync either way, and that it is usually not needed.
- **The log**, `/settings/eet/log` (`EetLogPage`): the statistics' period
  selector, 7 days by default, the period's summary, and the requests a day
  to a card, newest first; a header button exports the period as CSV with
  or without the XML (`EetLogExportDialog`, through the share sheet). With
  `?paymentId=` it lists that payment's requests instead, without a period
  or export. While the sync is off it says it shows this device's requests
  only.
- **A request**, `/settings/eet/log/[attemptId]` (`EetAttemptPage`): its
  state, a note when no answer was read, links to the payment, the refund of
  a reversal and the attempts before and after it, how it went, the sale it
  sent, and the request and response laid out for reading
  (`formatXmlForReading`), copied or shared as the exact text.
- **The payment detail** lists the payment's newest requests and opens the
  log on them (`PaymentEetAttempts`); a device without the owner's
  permission is asked for the PIN on the way, by the route's gate.

A row's state is `deriveEetAttemptState`: accepted, verified, unanswered
(sent, no answer read: it may have reached EET), retry and rejected (EET's
code), unsent (no request left: the lists read `hasRequest`, not the XML)
and unfinished (no outcome). The screens take the owner's id from
`useEetLogOwnerId`, which derives it and starts nothing. Only
`EetLogOwnerSync` in `app-background-jobs.tsx` syncs the owner
(`useEetLogOwnerSync`), and only while the switch is on, through the
account's own backends as the reservation owner's. Switched off, the sync
stops at once; what already synced stays on the relay and the other devices.

## Edge cases

| Case | Behavior |
|---|---|
| Payment claimed while EET was disabled | Never reported, even after enabling |
| Disable → re-enable | `enabledAt` moves forward; payments claimed before the new `enabledAt` whose sale was not created yet (device was offline/closed) are **never reported** |
| Disable with pending sales | Delivery continues; disabling only stops new sales |
| Claim removed after the sale was created | Sale still reported; no correction/storno is sent |
| Refund before the sale was created | The reversal is created once the sale exists |
| Refund of a payment with no sale or an unsupported sale | No reversal |
| Refund of a payment with a tip | A refund by amount or by items returns goods only, so its limit leaves the tip out; the tip has its own refund, which is reversed only when the sale reported the tip (tips belonged to the business) |
| Tip refund of a sale created before `reportedTipAmount` existed | No reversal; if the sale did report the tip, EET keeps it, which errs toward reporting more than was sold |
| Refund from the cash register of an amount with haléře | The refund records the exact amount; the storno carries the cash handed out, rounded to whole crowns, and of a whole refund the goods' storno takes the rounding of goods and tip together, so it is right whoever the tip belongs to. A rounding up past what the sales reported is cut by the cap |
| Tip entered as an amount while goods remain | Accepted and reversed as goods; the separate tip action and the dialog's note are what steer staff to the tip refund |
| Sale or extra money sale pending or rejected | The payment's reversals wait, for good if it is never confirmed |
| EET disabled, or environment or EIC changed, when the reversal is created | Reversal `unsupported`, never sent |
| Claim removed before creation | Not reported (query needs an active claim) |
| Overpaid / multiple claims | One sale for the first claim, capped at `payment.amount`; the rest is not reported (eet/0020); a refund of goods returns it first, so returning it reverses nothing and only a refund beyond it reverses the sale (eet/0024) |
| Two devices settle one payment while cut off from sync | One sale per settlement, each from its own device and cash register, when each device created its sale before the other's synced; otherwise the later settlement is unreported, like extra money. A refund returns unreported money first (eet/0024) |
| Document undecided, declined, or EET asked and unanswered | No sale; an answer of yes reports it then, with the settlement's date |
| Documents switched off | No new sale; sales already created are still delivered |
| Cash rounded or change left | The sale reports the cash received (78.90 charged, 79 or 80 received); the payment, its claim and the cash register keep 78.90. In Finito change left is a tip, so the payment is charged again for 80 (payment/0049) |
| Cash payment settled before the received amount was recorded | Reports `payment.amount` |
| First claim short of the amount | The sale reports what the claim brought; the rest is not reported |
| Non-CZK payment | No document, so no sale |
| Recording device offline or lost | After 10 minutes another device of the account creates and delivers its records, marked as repeated |
| Recording device alive while EET is down | After 10 minutes other devices retry too; every later message is a repeat with the same body, so EET sees one sale |
| App closed while an attempt waits for its answer | The next attempt is a repeat and the record counts as possibly recorded by EET |
| Payment created on one device, paid in cash on another | The device that took the cash reports it, with its own `id_pokl` |
| Recording device and another create the same sale while cut off from sync | Same row id; if the settings changed in between, the merged row can mix two snapshots and its next resend would be a second sale |
| Certificate expires while enabled | Nothing stops creation/delivery; EET rejects; after replacing the cert every rejected sale must be retried one by one |
| Certificate replaced with a different EIC | Pending sales keep the old EIC but are signed with the new cert. Retry fixes the EIC only if all prior attempts were rejected |
| Environment switched while sales are pending | Each sale keeps its env: old playground sales still go to playground, signed with the new (maybe production) cert, and vice versa |
| Playground `.p12` uploaded as a file | Stored as a non-test certificate → can resolve to `production` |
| `production` sale synced into a build without production URL | Retries every 15 min forever |
| Two devices retry the same sale | Web Lock is per browser, not per account: both may submit; the confirmation row is last-write-wins |
| Clock skew | `claimedAt` and `enabledAt` come from different device clocks; a claim just after enabling can fall before `enabledAt`. A device clock more than 5 minutes ahead can take over before the recording device's last possible first sending |

## Known gaps

1. **No correction for removed claims.** Refunds are reversed (see
   "Refunds and storno"), but removed claims and canceled-but-paid payments
   have no negative sale path.
2. **Silent loss on re-enable.** The `claimedAt >= enabledAt` rule drops
   payments whose sale creation had not run before a disable/enable cycle.
   A persisted "disabled since/until" window would fix it.
3. **A declined payment stays a candidate.** The job decides it again on
   every pass, so its work grows with the payments declined since EET was
   enabled.
4. **Expired certificate is not a gate.** Only the settings card warns
   (21 days ahead); nothing warns on the terminal, and sales keep failing.
5. **No bulk retry** of rejected sales after a configuration fix.
6. **Response verifier checks only** the signer's `O` field
   (`Generální finanční ředitelství`), validity dates and the signature — no
   chain to a trusted CA, so a self-signed cert with that `O` passes.
7. **Endless retry** with no cap and no escalation beyond the overdue badge.
8. **Private key syncs to every device** of the account (encrypted, but
   a compromised device leaks the signing key).
9. **Sale time = claim time**, not when the customer paid; for an IBAN
    transfer matched later by bank sync, `dat_trzby` is the match time.
10. **A late answer may be sent as a repeat at once.** A sale created when
    staff answered long after the settlement keeps the settlement's
    `saleAt`, which is what the delivery's priority counts from, so another
    device may send it as soon as it syncs.
