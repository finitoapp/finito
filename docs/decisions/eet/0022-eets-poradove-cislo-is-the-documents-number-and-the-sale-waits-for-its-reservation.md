# 0022 EET's pořadové číslo is the document's number, and the sale waits for its reservation

Status: accepted
Date: 2026-12-16

## Context

A sale's and a reversal's pořadové číslo (`porad_cis`) was the payment's or
the refund's id (tax-document/0004, 0026; `docs/eet.md`), because the sale
was often created before the document. The product owner decided on
2026-12-16 that it is the number of the tax document that documents the
sale or the reversal, so the merchant's records and EET name the same
thing. EET reports only payments that get a document (eet/0019), and the
sale must not wait for the document's content: its buyer, a rate or its
items.

Tax-document/0031 reserves a document's number at the decision to issue
it, before the document is complete.

## Decision

- A sale's `sequenceNumber` is the number reserved first for its payment's
  document (`eetPaymentsToReportQuery.documentNumber`). A payment is
  reported when eet/0019 says so **and** that number is reserved; until it
  is, the payment stays a candidate. The creation trigger (eet/0013) moves
  with every reservation written.
- The sale waits for the reservation, not for the document: a staff yes
  reserves with the answer, and the owner's issuing job reserves a document
  that waits.
- A reversal's `sequenceNumber` is the number reserved for its refund's
  corrective document (tax-document/0017), and the reversal waits for it
  while that document is due and not issued. It also waits while its
  payment's document is reserved but not issued, the app will still issue
  it (it is due or waits for what staff can give it in the app,
  tax-document/0020), and the refund issues corrections: only the issued
  document says whether the refund corrects anything.
- A refund no corrective document follows keeps the refund's id: one that
  corrects nothing (only money above the goods), one an older app
  recorded, which only staff's press corrects, and one of a payment whose
  document waits for items the app cannot name, so it is issued outside the
  app. So does a refund of a sale with neither a reservation nor a
  document.
- A document issued before reservations has none. EET then takes the
  number of the issued document instead: the payment's first sale
  document for a sale, the refund's corrective document for a reversal.
- The 10-minute takeover (eet/0009) reserves nothing: it sends the number
  the owner reserved, which syncs with the reservation, so every device
  sends the same body. An owner that never reserves leaves the sale waiting
  until staff issues the document on another device (tax-document/0013),
  which reserves from its own series.
- A payment whose money covered no goods (`broughtNoGoods`) gets no
  document, so no sale; before this it was reported on the decision alone.
- Sales and reversals created before this keep their stored
  `sequenceNumber`, so a resend is the same message. Nothing is migrated.
  A sale's `sequenceNumber` never changes once its row exists, and its
  payment's document is issued under that number when the device sees the
  sale (tax-document/0032).
- The longest number a format allows (a daily series, the full year, a
  three-letter code and a twelve-digit serial) is 25 characters, what
  `porad_cis` takes.

## Alternatives considered

- **Waiting for the issued document.** A document waiting for its buyer
  would hold the sale past the moment its money was received (eet/0019).
- **Reserving on the takeover.** See tax-document/0031.
- **A number for every refund.** A refund that gets no corrective document
  has no document to name; reserving one would put a number in the series
  that no document carries. Left open until the tax office asks.

## Consequences

- An owner device that is gone delays the sale until staff presses "issue
  here", up to the 48 hours of eet/0003 and past them.
- A refund recorded before its payment's document was issued waits for
  that document, and then for its corrective document when one is due. A
  document staff never completes keeps the refund's reversal waiting with
  it.
- A payment documented before reservations, whose sale was not created
  yet, is reported under its document's number, and so is the reversal of
  a refund corrected before reservations.
- A document issued before the reservation its sale went out under
  reached its device carries another number; it shows no POK and the
  payment detail names both (tax-document/0032).
- A sale's cash register (`id_pokl`) is still the recording device's,
  while its number can be from another device's series (the answering
  device's).

## Enforced by

- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > sends the number reserved for the payment's document as the sale's pořadové číslo, never the payment's id`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > waits while no device reserved the document's number, also past the takeover, and reports the number its owner reserves`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > a staff yes after the settlement reserves the number with the answer, and the sale goes out while the document waits for its buyer`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reports no sale for a payment whose short first settlement covered only its tip, which gets no document`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reverses a refund under its corrective document's number`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reverses a refund of money above the goods, which no corrective document corrects, under the refund's id`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reports a payment documented before reservations under its issued document's number`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > reverses a refund corrected before reservations under its issued corrective document's number`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: the document's number > a refund of a payment whose reserved document is not issued yet waits for that document and then for its corrective document`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: reversals of extra money > refunding the second payment of an overpaid bill reverses only its sale`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: takeover > creates a sale its recording device never created`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: takeover > takes over a reversal only after its sale's confirmation and the priority`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetCreationTriggerQuery > moves when a document's number is reserved, and the candidate carries that number`
- `packages/core/src/modules/eet/eet-queries.test.ts > eetCreationTriggerQuery > reads the latest reservation by its index, never walking the reservations`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: one number for the sale and its documents > a sale keeps the number it went out under when an earlier reservation arrives, and the document that waited for its buyer is issued under that number`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > freezes the sale data of a payment`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber as EET's pořadové číslo > the longest number the format allows fits EET's 25 characters`
