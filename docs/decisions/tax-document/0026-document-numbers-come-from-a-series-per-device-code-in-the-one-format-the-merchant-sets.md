# 0026 Document numbers come from a series per device code, in the one format the merchant sets

Status: accepted
Date: 2026-12-15

## Context

A tax document needs an evidenční číslo (ZDPH § 29 odst. 1 písm. e)) that
identifies it uniquely among the merchant's documents; a merchant may
number in several series, and a gap is allowed when it can be explained
(directive 2006/112/ES art. 226(2)).

`tax-document/0004` took the serial from one series of the account, the
year's largest synced serial or the one the device kept. Two devices that
issued before either synced the other's document gave one number twice. A
series per device was waiting for a code a merchant can read; every device
now has one (device/0001).

Accountants and merchants ask for a number that shows the month or the day,
or a shorter year or serial, as the payment number series offered without
ever rendering it.

## Decision

- Every device issues in its own **series**: its numbering code and the
  **period** the format restarts in, a canonical key from the issue's
  Prague day: `2027`, `2027-12` or `2027-12-15` (`documentPeriod`). The
  device takes its code at its first number (device/0001).
- The serial is one above the larger of the series' largest synced serial,
  deleted rows included, and the last serial this device kept in its
  device database (`taxDocumentSerial`, per account, code and period),
  written before the document row.
- The account has one format (`taxDocumentNumberSeries`, synced; an unset
  column reads as its default): the serial's digits, the year full or
  short, and one **reset**, yearly, monthly or daily, which picks the
  period. Each is its own column, so two devices editing different controls
  at once keep both edits. The defaults are six digits, the full year and a
  yearly reset.
- A number reads the period's parts without separators, the year in the
  width set, then the code and the serial: `2027-A-000042`, `27-B-0042`,
  `202712-A-000042` (`formatDocumentNumber`). The date leads, so a year's
  documents of every device sort together as text. No merchant prefix.
- A format change applies to the next document. The number holds every
  part of its period, so a series after the change never repeats a number
  of one before it, and going back to an earlier reset continues that
  period's serial; the form should say to change it on 1 January, since
  the accountant sees a new series.
- The row keeps `codeIndex` and `period`, and its id comes from the device,
  the code, the period and the serial (`createTaxDocumentId`): with a
  monthly or daily series a device's year and serial repeat within a year.
- One `lockManager.request` keyed by the account holds three steps, as
  before: read the payment's documents again and stop when there is one,
  take the number, write the row and wait for the write to complete. Two
  tabs of one device then never take one serial. The series' serial reads
  go through queries no screen reads (`largestSerialQuery`,
  `lastTaxDocumentSerialQuery`), each followed by this tab's own write, so
  no tab answers them from the cache of a query a screen keeps loaded.
- A corrective document (tax-document/0017, 0018) numbers in the series of
  the device that issues it. A number is frozen in the document's content
  and never changes.
- EET keeps receiving the payment's id as its pořadové číslo (docs/eet.md).
  Since tax-document/0031 and eet/0022 it receives the document's reserved
  number instead.

## Alternatives considered

- **One series of the account** (tax-document/0004). Two offline devices
  give one number.
- **A prefix the merchant types per device.** Letters given in order need
  no setting.
- **A prefix per account,** for a merchant who runs two accounts under one
  IČO. Both accounts then have a device `A` and can give one number, which
  the Act forbids per taxpayer, not per account. Setting a business up that
  way is the merchant's choice and the collision is theirs to avoid; the app
  does not guard against it.
- **The code before the date** (`A-2027-000042`). A year's documents would
  sort apart by device.
- **Two flags, show the month and show the day**, instead of one reset.
  They allow a day without its month and two ways to write daily
  numbering that every edit and preview would have to convert.
- **The kept serial in the app database.** It is what a device whose app
  database was emptied goes on from, so it stays in the device database.

## Consequences

- A series can have a gap: a device that kept a serial and failed before
  the row was written skips that number.
- Two devices that took one code before seeing each other (device/0001)
  can give one number until one takes a new code. No row is lost, since
  the row id comes from the device id.
- Documents from before codes keep their numbers, `2026-000042`, and their
  rows hold no code or period; they never collide with a new number.
- Two accounts of one IČO number independently and can repeat each
  other's numbers.
- `taxDocument.year` and its index stay for the documents before codes
  and the accountant's export, which narrows by year.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > starts a series at 1`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > goes one above the larger of the synced serial and the one kept on the device`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > documentPeriod > is the Prague year, month or day the format restarts in`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber > reads as the year, the code and a six-digit serial by default`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber > renders the period %s with a %s year and %i digits as %s`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber > names the code and never cuts a serial wider than its digits`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > createTaxDocumentId > is one id per device, code, period and serial`
- `packages/core/src/modules/tax-document/tax-document-sample.test.ts > sampleDocumentNumber > reads as this device's first number in the format set, under A before the device has a code`
- `packages/app-shared/src/document-number-format-options.test.ts > each toggle offers exactly the values the series row accepts`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two devices number in a series each`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a monthly series restarts each month, and each document keeps its own row`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a format change in the middle of a year repeats no number`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device numbers in the order it issues and restarts at 1 in a new Prague year`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device whose app database was emptied never reuses a serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two accounts on one device number apart`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two issuers running at once on one device take two serials`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > concurrent first edits preserve both format fields and default the others`
- `packages/core/src/modules/accounting-export/accounting-export-queries.test.ts > the accountant export seeks a period's documents by year, never walks them all`
