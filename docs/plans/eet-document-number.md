# EET sends the document number

Status: Phases 1–3 (and Phase 4: tax-document/0031, eet/0022, eet/0023, `docs/eet.md`) implemented on feat/eet-document-number. Still to do: the device measurement in Phase 3 (settlement → reservation → sale created → first attempt). Base: `origin/main` (ac794493), which carries
the document issuing policy (tax-document/0027–0030, eet/0019–0021).

## Goal

- EET's `porad_cis` is the number of the document the sale or reversal is
  documented by, never a payment or refund id.
- A payment is reported only when (1) it gets a document (policy "always" or
  staff's yes) and (2) EET reports it (policy "always" or staff's yes). That
  is `eetReportsPayment` today (eet/0019) and stays.
- The sale does not wait for the document to be complete: a document that
  waits for a buyer above 10 000 Kč (0016), a line's rate or its items
  (0005, 0019) still has its number, and the sale goes out with it.
- A document prints (and is handed out as a PDF) only once EET answered it
  with a POK, or once EET is out: a failed attempt, an unanswered one, or
  10 s since the document was issued without a POK. It then prints
  "EET: čeká na potvrzení" where the POK goes. A later copy shows the POK.
- A sale EET rejects (a data error, not an outage) does not block printing:
  the document prints "čeká na potvrzení" and the payment detail shows the
  error, as it does today.

## The shape of the change

A document gets its number in two steps:

1. **Reserved** when the decision to issue it is known and its payment
   counts as paid: the document state is `waits`, `broughtLess` or `due`
   (`derivePaymentDocumentState`), i.e. decided "issue" with goods. The
   owner device (`documentOwner`) takes the next serial of its series
   exactly as `takeDocumentNumber` does today and writes a reservation row.
2. **Issued** when its content is complete, under the reserved number and
   id. `issuedAt` stays the moment of issue; the number's period is the
   reservation's.

The EET sale is created from the reservation, not from the document.

## Phase 1: reservation (tax-document)

- New table `taxDocumentReservation` in `tax-document.ts`, registered in
  `evolu/schema.ts`, owned and written only by `tax-document-actions.ts`:
  `id: TaxDocumentId` (the id the document will have, `createTaxDocumentId`),
  `paymentId`, `refundId` (null for a sale's document), `deviceId` (the
  series' device), `codeIndex`, `period`, `serial`, `year`, `number` (the
  formatted number, frozen: a later format change does not renumber it),
  `reservedAt`. Indexes on `paymentId` and `refundId`.
- Split `takeDocumentNumber` into `reserveDocumentNumber` (serial + formatted
  number, no content) and the content step. `issueWhen` takes the
  reservation of the payment/refund when there is one, otherwise reserves
  and issues in one batch (the press on another device, 0013, when the
  owner never reserved).
- `largestSerialQuery` reads the larger of documents' and reservations'
  serials, so a reserved serial is never given twice. The device-side
  `keepLastTaxDocumentSerial` already covers the unsynced case.
- `issueDueTaxDocuments` (the issuing job) also reserves for every payment
  this device owns in state `waits`/`broughtLess`/`due` without a
  reservation. The trigger (`taxDocumentTriggerQuery`, 0008) already moves
  on what decides it.
- `answerDocumentQuestion` / `giveBuyer` / `issueWithoutBuyer`: the saving
  device owns the document (0028) and writes the reservation in the same
  batch as the answer when the state allows it, so a staff yes reaches EET
  without waiting for the job.
- Corrective documents (0017, 0018): the same reservation at
  `deriveRefundCorrectionState` `due`/`waits`, keyed by `refundId`.
- Tests beside: reservation at each state, no reservation for
  `undecided`/`declined`/`broughtNoGoods`/`none`, the issued document keeps
  the reserved id and number, no serial reused across documents and
  reservations, the other-device press with and without a reservation.

## Phase 2: EET reports the reserved number

- `eetPaymentsToReportQuery` joins the payment's reservation (`refundId`
  null); a candidate without one is skipped and picked up when it appears.
  `eetCreationTriggerQuery` must move on a new reservation.
- `createEetSale`: `sequenceNumber` = the reservation's `number`
  (`EetSequenceNumberSchema.decode`; the default and every allowed format
  fits `string25`, add a test that the longest format does).
- `eetRefundsToReverseQuery` / `createEetReversal`: `sequenceNumber` = the
  corrective document's reservation number; a refund without one waits.
  See open question 1 for refunds that get no corrective document.
- Takeover after 10 minutes (eet/0009) stays: the number is in the synced
  reservation, so any device sends the same body.
- Sales created before the change keep their `sequenceNumber` (a resend
  must be the same message). No migration. Production starts on
  `productionFrom` (eet/0018), so only playground sales carry payment ids.
- Behaviour change to record: `broughtNoGoods` (a decided payment whose
  money covered no goods) gets no document, so no sale.
- Tests in `eet-reporting-job.test.ts` / `eet-actions.test.ts`: the sale
  waits for the reservation, sends its number, a staff yes after settlement
  sends the number reserved with the answer, takeover sends the same number.

## Phase 3: printing waits for the POK

- `EetSaleOfPayment` / `EetReversalOfPayment` gain `lastAttemptResult` and
  `hadUnansweredAttempt` (both on the row already).
- New pure helper in `tax-document-utils.ts`:
  `documentEet(document, sale | reversal | null, eetDue, now)` →
  `{ type: "none" }` (EET does not report it) | `{ type: "confirmed", pok }`
  | `{ type: "sending", printableAt }` | `{ type: "waiting" }` (outage:
  a `retry`/`rejected` attempt, an unanswered one, or `now >= issuedAt +
  10 s`). `eetDue` is `eetReportsPayment` for the payment (or a sale exists).
  `EET_PRINT_WAIT_MS = 10_000`.
- `IssuedDocument.eetCode` becomes `eet` of that type; `documentText` /
  `documentPrintRows` print `EET POK: …` for `confirmed` and
  `EET: čeká na potvrzení` for `waiting`.
- UI: the print and hand-out presses are disabled with "Odesílám do EET…"
  while `sending`, and re-render at `printableAt` (`useNow`).
  - Web: `features/activity/document-printout-button.tsx`,
    `payment-detail-documents.tsx`.
  - Native: `features/shared/use-print-document.ts`,
    `use-hand-out-document.ts`, `features/activity/document-printout-button.tsx`,
    `payment-detail-documents.tsx`, `refund-detail-documents.tsx`,
    `document-detail-page.tsx`, `features/payment-wait/paid-document.tsx`.
  - New keys (en/cs/sk/vi): `paymentDetail.taxDocument.sendingToEet`.
- Measure on a device: settlement → reservation → sale created → first
  attempt. If the jobs' triggers take seconds, the 10 s run out before
  EET is asked and most receipts print "čeká na potvrzení".

## Phase 4: decisions and docs

- `tax-document/0031`: a document's number is reserved when the decision to
  issue it is known, and the document is issued under it later. Marks the
  EET consequence of 0004 as replaced (0004 stays accepted for the series).
- `eet/0022`: `porad_cis` is the document's number, the sale waits for the
  reservation and not for the document; refines eet/0019.
- `eet/0023` (or tax-document): a document prints once it has a POK or EET
  is out (failed, unanswered, 10 s), then with "čeká na potvrzení".
- `docs/eet.md`: the field tables (`sequenceNumber`), "The code a tax
  document shows", the reversal table. `docs/glossary.md` if "reservation"
  needs a word.

## Review follow-up (tax-document/0032)

- A document's id is `issuedDocumentId(issuing device, reservation)`, so two
  devices issuing under one reservation write two rows with one number;
  0018's cancel offers the later one and sends EET nothing.
- A payment's document takes the reservation its sale went out under
  (`paymentReservationsQuery` orders it first); a sale's `sequenceNumber`
  never changes. A standing document whose number differs from its sale's
  shows no POK and the payment detail names both
  (`paymentDetail.taxDocument.eetNumberMismatch`).
- The "issue outside the app" notice names the reserved number
  (`paymentReservedNumberQuery`, `paymentDetail.taxDocument.outsideAppUnder`).
- The print wait counts from `min(createdAt, first seen here)`
  (`documentEetSeenAt`, `useEetSending`).
- `paymentDocumentFollowsInApp` and its loaders live in
  `tax-document-queries.ts`; EET's trigger reads `max(createdAt)` of
  reservations over `taxDocumentReservation_createdAt`.

## Open questions

1. A refund gets its corrective document from the same per-device series
   (tax-document/0017, 0026): "Opravný daňový doklad", or "Doklad o
   vrácení platby" for a receipt without a buyer. Left without a number are
   the refunds `deriveRefundCorrectionState` sends outside the app
   (`correctOutsideApp`, `issueOutsideApp`): their reversal needs a rule.
2. The owner device never reserves (gone, wiped): the sale waits until
   staff presses "issue here" on another device (0013), which reserves from
   its own series. Acceptable, or should the 10-minute EET takeover also
   reserve?
