# 0031 A document's number is reserved at the decision, and the document is issued under it later

Status: accepted
Date: 2026-12-16

## Context

EET's pořadové číslo is to be the number of the document that documents
the sale or the reversal (eet/0022). A sale must reach EET at the latest
when its money is received (eet/0019), but a document can wait long after
its payment counts as paid: for a buyer above 10 000 Kč
(tax-document/0016), for a line's rate or for staff to name its items
(tax-document/0005, 0019). The sale cannot wait for the document, so the
number has to exist before the document's content does.

A number comes from the series of the device that takes it
(tax-document/0026), under the issuing lock, and must never be given twice.

## Decision

- A document's number is **reserved** once the decision to issue it is
  known and its payment counts as paid: `derivePaymentDocumentState` is
  `due`, `waits` or `broughtLess` (`reservesDocumentNumber`). The device
  that owns the document (`documentOwner`, tax-document/0012, 0028) takes
  the next serial of its own series exactly as a document took it before,
  inside the issuing lock, and writes a `taxDocumentReservation` row: the
  id the document will have, the payment, the refund (null for a sale's
  document), the series' device, code, period and serial, the number
  formatted then, and the moment.
- The issuing job reserves for each document this device owns that waits
  (`issueDueTaxDocuments`). Staff's answer (`answerDocumentQuestion`,
  `giveBuyer`, `giveLineRates`, `issueWithoutBuyer`, `nameItems`) writes the
  reservation in the answer's batch when the document still waits, so EET
  does not wait for the job. A due document is reserved in the batch that
  issues it.
- A document is **issued** under the earliest reservation of its payment
  (or refund) that no document was issued under yet, whichever device took
  it: its id, code, period, serial and number are the reservation's, its
  `issuedAt` the moment of issue, and its `deviceId` the device that issues
  it. (Since tax-document/0032 its id is the issuing device's under the
  reservation, and a payment's document prefers the reservation its EET
  sale was sent under.) Without one it reserves and issues in one batch: the press on another
  device when the owner never reserved (tax-document/0013) reserves from
  the pressing device's series.
- A refund's corrective document (tax-document/0017) is reserved the same
  way, keyed by its refund, when it is due; the refund's device reserves it
  in the batch that issues it. A cancel (tax-document/0018) and a
  replacement for a buyer (tax-document/0022) take their number as they are
  issued and reserve nothing.
- A series' largest serial counts its reservations too
  (`largestSerialQuery`), and the serial kept in the device database covers
  a reservation not synced yet, so a reserved serial is never given again.
  The numbering screen's last serial of a code counts them as well
  (`lastSerialsInPeriodQuery`).
- The number is frozen in the reservation: a format change after it does
  not renumber the document.
- A payment whose money covered no goods (`broughtNoGoods`) gets no
  document, so no reservation.

## Alternatives considered

- **Reporting the payment's id until the document is issued.** EET would
  name something the merchant's records do not hold.
- **Issuing the document at the decision, with what is known.** A document
  is frozen at issue (tax-document/0006); one waiting for its buyer cannot
  be issued without it.
- **Reserving on the takeover device after EET's 10 minutes.** It would
  number a document from a series its owner may still use for it; staff's
  press (tax-document/0013) already settles who issues.

## Consequences

- The EET consequence of tax-document/0004 and 0026 (the payment's id as
  the pořadové číslo) is replaced: EET reports the reserved number
  (eet/0022).
- A document issued long after its reservation carries a number of the
  period it was reserved in, which can be an earlier day, month or year
  than its date of issue. `taxDocument.year` stays the year of issue, as
  the accountant's export reads it.
- A document issued on another device than its owner shows the owner's
  code in its number and the issuing device as its device.
- Two devices that reserve for one payment while cut off from each other
  leave two reservations; the earliest numbers the first document and EET,
  and a serial no document is issued under stays a gap
  (tax-document/0026). Tax-document/0032 says what follows when a document
  and its sale still end up under different numbers, and when two devices
  issue under one reservation.
- A payment documented before reservations has none, so a sale still due
  for it waits; only playground sales were reported then (eet/0018).
- An owner that waits keeps looking up its reservation on every pass of the
  issuing job, a few index seeks per waiting document.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a document that waits for its buyer has its number reserved by its owner, and is issued later under that id and number, at the moment of its issue`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a due document takes its number in the batch that issues it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > no number is reserved for a payment whose document is undecided or declined`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > no number is reserved for a payment whose short first settlement covered only its tip`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a staff yes to a document that waits reserves its number in the answer's batch, from the answering device's series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > the numbering screen shows a reserved serial as its code's last, before its document is issued`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a reserved serial is never given again: a document issued after it takes the next one, and the reserved document keeps its own`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a press on another device issues under the number the owner reserved, and one with no reservation reserves from the pressing device's series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers reserved at the decision > a refund's corrective document takes its number in the batch that issues it, keyed by the refund`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: the buyer above 10 000 Kč > the device where staff saves the buyer issues the document at once, under the number the till reserved, and the till issues none`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > reservesDocumentNumber > reserves the number of a decided document that counts as paid, with goods, whether it is due or still waits, and of no other`
- `packages/core/src/modules/tax-document/tax-document-query-plans.test.ts > the reads of one payment, document or refund, the issuing job's trigger and what waits for a document seek the history, never walk it`
