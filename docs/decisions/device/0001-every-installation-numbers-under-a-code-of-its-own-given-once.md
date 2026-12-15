# 0001 Every installation numbers under a code of its own, given once

Status: accepted
Date: 2026-12-15

## Context

A document number must identify one document of the merchant (ZDPH § 29
odst. 1 písm. e), directive 2006/112/ES art. 226(2): "a sequential number,
based on one or more series, which uniquely identifies the invoice"). The
devices of one account number offline, so a series one device can extend
without asking the others is the only way two devices never give one number
twice. The same holds for payment numbers, whose serial and date are the
variable and specific symbols a bank transfer is matched by.

A device id is random per install (`device-client.ts`), so a device
restored from the recovery phrase is a new device, and a merchant reads a
device id no better than a code they never set.

An offline terminal cannot see another terminal start numbering under its
code, so handing a code from one device to another can never guarantee the
previous holder has stopped.

## Decision

- Every device numbers under a **numbering code**: an index from 1 to 9999,
  read as letters (`codeLetter`: 1 is A, 26 Z, 27 AA, 703 AAA). The first
  device of an account is A, the next B, and so on.
- A device takes its code lazily, at its first number (a payment or a
  document), inside one lock per account (`loadOrTakeNumberingCode`), which
  takes no other lock, so the payment and document locks can hold it. No
  migration or job gives codes ahead of time.
- `numberingCode` holds one **assignment** per device, its id derived from
  the device id alone, so concurrent writes for one device converge on one
  row. `usedNumberingCode` **reserves** every code ever given for good,
  keyed by its index. Both are written only by `numbering-code-actions.ts`.
  A new code is one above the largest reservation, the largest live
  assignment and the code this device kept, so a code is never given twice.
- A device also keeps its code in its device database, per account
  (`deviceNumberingCode`). The device database outlives the app database
  when the account is removed from the device and added again, and the
  device id stays. Such a device recovers its kept code only while neither a
  reservation nor a holder of that code has synced; otherwise it takes a new
  one.
- A code is never transferred. A new installation, a restored device
  included, starts a series of its own at its first number.
- Two devices that took one code before either saw the other's row both
  number under it. Numbering is never blocked: the code is listed as a
  **collision** (`sharedCodes`), and either device can take a new code
  (`takeNewNumberingCode`). That request rechecks under the lock that this
  device still holds the code it was shown and another device shares it; a
  stale one, after a PIN prompt that outlived the collision, changes
  nothing.
- A payment created without a device numbers under no code, and so does
  every payment the CLI creates: the CLI never takes a code for the device
  a payment names (payment/0039).

## Alternatives considered

- **A code derived from the device id.** Unique without coordination, but a
  merchant cannot read it.
- **A takeover**, a restored device continuing another device's code
  behind a confirmation. Tried in this change and dropped: an offline
  original keeps numbering under the code, and the account shows a single
  holder after sync while both gave the same next number.
- **Several rows per device, the code updated in place** (the plan's first
  drafts). Concurrent takes left two live rows for one device that every
  screen and writer had to break a tie between, and dropping a left code
  would let it be given again.
- **Codes given by a migration or a background job after the first
  sync.** The terminal is reachable only after restore-sync, so at the first
  number the device's rows are as current as such a job would see them.
- **Codes the merchant types.** Left for later; letters given in order need
  no setting.

## Consequences

- A replacement device starts a separate series.
- Two devices taking a code in the same moment before seeing each other, or
  a device re-added offline, number under one code until the merchant takes
  a new one: those numbers repeat. The collision is shown, not prevented,
  and an offline device can only check the assignments it has synced.
- Every new device id uses a code for good, and on Payky's web a new
  browser profile or cleared site data is a new device id, so an account
  can pass 99 codes. It has at most 9999; the next throws. Four digits are
  the most the specific symbol carries (payment/0039).
- Payment numbers (payment/0039) and document numbers (tax-document/0026)
  carry the code.
- Finito shows the code on Document numbering, reached from Receipts
  (settings/0010) under the `settings` permission: this device's code (none
  before its first number), the codes of the account's devices, and a
  collision with the way to a new code, which home shows too. Payky numbers
  under a code with no screen for it.

## Enforced by

- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > codeLetter > reads 1 as A, 26 as Z and goes on with two letters`
- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > numbering codes > codes go A, B, C and a device keeps its own`
- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > numbering codes > two takers on one device get one code`
- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > numbering codes > two devices taking a code at once are listed as a collision until one takes a new code`
- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > numbering codes > a device whose app database was emptied keeps its code`
- `packages/core/src/modules/numbering-code/numbering-code-actions.test.ts > numbering codes > codes go on past the ninety-ninth`
- `packages/core/src/modules/numbering-code/numbering-code-isolation.test.ts > the numbering code table is isolated > only numbering-code-actions.ts writes it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device whose app database was emptied never reuses a serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a replacement installation starts its own series`
- `packages/core/src/modules/numbering-code/numbering-query-plans.test.ts > the reads that give a code and a payment serial seek an index, never walk the table`
