# 0030 An answer counts against the row as it is now, so a stale no or EET answer changes nothing

Status: accepted
Date: 2026-12-16

## Context

Staff answer the question a device showed them (`tax-document/0028`), and
another device may have answered it in the meantime. Its `issue: "yes"`
can sync long before its document does, since the document may still
wait on a buyer, a rate or named items. A "no" written over that yes took
the document away, moved `deviceId` and `givenAt` to the device that saw
an old question, and the payment went without a document staff had asked
for. An EET answer written over another device's one would switch what is
reported the same way.

## Decision

- `answerDocumentQuestion` reads the input row inside the lock of
  `tax-document/0004` and answers it as it is then, not as the question
  showed it.
- A "no" counts only while the payment is undecided, the one question that
  offers it. Over a yes, or for a payment its group's policy gives a
  document anyway, it writes nothing and issues nothing; over another no it
  writes nothing either.
- An `eet` answer counts only while the row holds none. One given already
  stays, before the document and after it; the rest of the answer (a yes
  after a no) still counts.
- A yes after a no still issues (`tax-document/0028`): a document is what
  staff can still ask for, and a stale yes cannot be told from a deliberate
  one.

## Alternatives considered

- **Send the question staff saw with the answer and refuse when the row
  moved since.** It also refuses an answer that still fits, and it needs
  the question's version carried through both apps.

## Consequences

- The device that answered first keeps the document and its EET answer;
  the second answer's device shows the answer once the row reaches it.
- A stale answer returns no document and no error, as an answer after the
  document does.
- A stale yes over a deliberate no still issues a document.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a no given before another device's yes synced leaves that yes, its owner and its time, and the owner still issues`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a no for a payment its group's always gives a document writes nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > an EET answer given already stays, before the document and after it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a yes after a no keeps the EET answer the no left and issues`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a no issues nothing and keeps what else the input held, a later yes issues, and an answer after the document writes nothing`
