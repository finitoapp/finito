# 0023 A document prints once EET confirmed it or is out, and then says it waits for the confirmation

Status: superseded by tax-document/0036
Date: 2026-12-17

## Context

A document that EET reports carries its sale's or its reversal's POK
(`docs/eet.md`, "The code a tax document shows"), and eet/0022 made the
sale's pořadové číslo the document's number, so the sale goes out as soon
as the number is reserved. A print or a PDF made before EET answered had no
code, and a guest handed it could not check the sale. EET never blocks
checkout (eet/0002), and an outage must not keep the guest at the counter.
The product owner decided on 2026-12-16 that a document waits for its POK,
but not for long, and not through an outage.

## Decision

- A document EET reports is printed or handed out as a PDF only once EET
  answered its sale (or, for a corrective document, its refund's reversal)
  with a POK, or once EET is out for it: its last attempt failed
  (`lastAttemptResult` `retry` or `rejected`), an attempt went unanswered
  (`hadUnansweredAttempt`), or 10 s (`EET_PRINT_WAIT_MS`) passed without a
  POK since the document was issued or since this device first showed it,
  whichever was earlier (`documentEetSeenAt`).
- Until then the print and the hand-out press are disabled and say
  "Sending to EET…" (`paymentDetail.taxDocument.sendingToEet`). They enable
  themselves at the deadline, without a press; nothing prints by itself
  (tax-document/0011).
- A document printed while EET is out prints "EET: čeká na potvrzení"
  where "EET POK" goes, and the screen shows the same row. A later copy
  prints the POK.
- A sale EET rejected (a data error, not an outage) does not hold the
  print: the document prints "čeká na potvrzení" and the payment detail
  shows the error, as before.
- A document EET does not report prints at once with no EET row: its
  payment is not reported (`eetReportsPayment`, eet/0019) and has no sale,
  a sale of another settlement reports the payment, its sale is never sent
  (`unsupportedReason`, such as a sale before production starts, eet/0018),
  or it is a corrective document of a payment with no sale sent, or a
  cancellation, which has no refund to reverse.

## Alternatives considered

- **Printing at once and the code on a later copy only** (the rule before).
  Rejected: the first paper is the one the guest takes.
- **Waiting for the POK without a limit.** Rejected: an outage would hold
  the guest at the counter, against eet/0002.
- **Holding the print after a rejected sale.** Rejected: a data error is
  not fixed by waiting, and the document is owed anyway.

## Consequences

- The 10 s count from the document's `createdAt`, Evolu's hybrid clock,
  which another device can push ahead, or from the moment this device first
  showed the document when that was earlier, so a press is never held
  longer than 10 s here; a restart of the app forgets that moment, which
  restarts a wait of at most 10 s. A slow chain from settlement to the
  sale's first attempt eats into them, and a document then prints "čeká na
  potvrzení" though EET would have answered; to be measured on a device.
- A document whose sale went out under another number shows none of its
  POK and prints at once (tax-document/0032).
- Before the sale exists, whether EET is to report a payment is read as
  the EET job reads it (`paymentEetDue`): its document decision, EET's
  policy and when EET was switched on.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is the POK once EET confirmed the sale or the reversal`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is sending until 10 s after the document was issued, while nothing says EET is out`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > counts its 10 s from when this device first saw it when that was earlier, as when another device's clock pushed the document's createdAt ahead`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is waiting at once after $name`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is none for a document EET does not report, and for a sale EET never sends`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > saleDocumentEet > is never the code of an extra money sale or of another settlement's sale`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > saleDocumentEet > waits for a sale not created yet only while EET is to report the payment`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > correctionEet > is its refund's reversal, due while the payment has a sale EET is sent`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > correctionEet > is none for a cancellation, which has no refund to reverse`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > says EET is waiting for its confirmation while the document is sent or EET is out`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a document EET has not confirmed prints EET: čeká na potvrzení where the code goes, on one row, and a later copy prints the code`
- `packages/app-shared/src/payment-documents.test.ts > paymentEetDue > is due for a payment EET covers and its group's policy reports, as the EET job decides it`
- `packages/app-shared/src/payment-documents.test.ts > paymentEetDue > is not due while EET is off, for a payment before EET was switched on, or a group EET never reports`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > holds the print while the document is sent to EET, and offers it by itself at the deadline, printing EET: čeká na potvrzení`
