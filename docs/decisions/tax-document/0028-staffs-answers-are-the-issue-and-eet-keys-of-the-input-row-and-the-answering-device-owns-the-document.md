# 0028 Staff's answers are the issue and eet keys of the input row, and the answering device owns the document

Status: accepted
Date: 2026-12-16

## Context

`tax-document/0027` leaves a payment's document to staff when its group's
policy asks, and EET's own policy may ask as well. The answer has to sync,
survive older versions and come with an owner, as everything staff gives for
a document already does in the `taxDocumentInput` row
(`tax-document/0012`).

## Decision

- Staff's answers are two keys of the payment's input row: `issue` (`yes` or
  `no`, whether the payment gets a document) and `eet` (`yes` or `no`,
  whether it is reported), written with `deviceId` and `givenAt`
  (`answerDocumentQuestion`) inside the lock of `tax-document/0004`, every
  other key kept.
- The answering device owns the document. When the answer leaves nothing
  else the document waits for, that device writes it in the same batch.
- A "yes" for a payment whose document is decided already (by the policy
  in force at its settlement, or an earlier `issue: "yes"`) moves nothing:
  it keeps `deviceId` and `givenAt`, so the owner stays the device that
  settled or answered first, and it never issues a document. Only the
  `eet` it carries is written, with its own `eetGivenAt`. Otherwise a
  device that answers EET before another device's document syncs would
  take the document over and issue a second one.
- A "no" can later become a "yes". Once the payment holds a document an
  answer leaves the document, `deviceId` and `givenAt` as they are; one
  that carries `eet` writes the `eet` key with `eetGivenAt`, and
  `issue: "yes"` where no issue answer was given, since an "always"
  document is issued within seconds and EET may still ask (`eet/0019`). An
  answer over a row this version cannot read writes nothing and says so,
  as every save there does.
- One row, not a table of EET answers: the EET answer means nothing
  without the document answer, and one batch keeps them together.

## Alternatives considered

- **A table of its own for the answers.** Two rows of one payment could
  disagree about which device owns the document.

## Consequences

- An answer moves the issuing job as any input does (`tax-document/0012`).
- A device that receives the answer before the document sees another owner
  and issues nothing.
- The EET job counts its takeover from `givenAt` only while `issue` was
  answered, and from `eetGivenAt` (`eet/0019`).
- An answer counts against the row as it is when written, so a "no" over
  another device's yes, or an `eet` over one given already, writes nothing
  (`tax-document/0030`).

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > never declines and staff's yes issues anyway, owned by the device that answered; staff's no declines under always`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a payment of an asking group gets none by itself, and the device that answers yes writes its document at once with the answer`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a no issues nothing and keeps what else the input held, a later yes issues, and an answer after the document writes nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > an answer over an input this app cannot read leaves it as it was and issues nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > an EET answer after the document writes its eet key with its own time and the yes it implies, and leaves the document as it was`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > an EET answer for a payment that gets its document anyway moves no ownership and issues nothing there`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > an EET answer after another device's yes keeps that device the owner and its answer's time`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > takes staff's EET answer for a payment whose document was already issued by itself: a yes reports it, a no does not`
