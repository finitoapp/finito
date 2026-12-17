# 0004 Document numbers come from one series of the account

Status: superseded by tax-document/0026
Date: 2026-12-03

## Context

A tax document needs an evidenční číslo (ZDPH § 29 odst. 1 písm. e)). The
Act does not define it: it must be unique for the merchant, and a merchant
may number in several series.

Devices issue offline, and nothing shared by the account can give unique
numbers there: `paymentLastNumber` is a last-write-wins singleton, and two
offline devices get the same payment number from it. A series per device
would, under a code in every number, and a merchant has no way to set such
a code yet.

One device can have two writers, because every browser tab runs the app's
jobs under the same device id. And a device's app database can be removed
before its documents synced.

## Decision

- The serial is one above the larger of two numbers: the largest serial
  among the account's synced documents of the year, from any device, and
  the last serial this device kept in its device database
  (`taxDocumentSerial`, not synced, per account and year). The kept serial
  is written before the document row.
- A number reads `YYYY-NNNNNN`, such as `2027-000042`, both parts of a
  fixed width. The year is the year of issue in Europe/Prague, and each
  year starts at 1.
- The row id comes from the device id, the year and the serial
  (`createTaxDocumentId`), so two devices that take one serial write two
  rows.
- One `lockManager.request` keyed by the account holds three steps: read
  the payment's documents again and stop when there is one, take the
  serial, write the row and wait for the write to complete. Two tabs of one
  device then never take the same serial.
- Inside the lock the device asks whether the payment has a document
  through a query no screen reads (`standingDocumentIdsOfPaymentQuery`), and takes
  the payment's facts from the query of undocumented payments. Evolu answers
  a query a tab already loaded from that tab's cache until the tab writes or
  another tab's write is announced to it, so a query a screen keeps loaded
  could still hold the rows from before another tab's document. Both serial
  reads are followed by this tab's own write, which drops their cached
  answer before the next document.

## Alternatives considered

- **A series per device**, under a code derived from its device id. Unique
  offline, but a merchant cannot read such a code and cannot set it. It
  waits for a prefix the merchant sets.
- **The serial from the synced rows alone.** A device whose app database
  was removed before its documents synced would give their numbers again.

## Consequences

- A device that kept a serial and failed before the row was written skips
  that number. A series can have a gap.
- Two devices that issue before either synced the other's document give
  one number, which breaks the uniqueness the Act asks for. No row is lost,
  since the row id comes from the device id, and neither document is
  renumbered. Nothing here prevents it. The follow-up gives a series a
  prefix the merchant sets and decides whether a series and its last serial
  belong to a device.
- EET keeps receiving the payment's id as its pořadové číslo, not the
  document's number: the sale is often created before the document and
  exists where documents are off. Replaced by tax-document/0031 and
  eet/0022: the number is reserved before the document is issued and EET
  receives it.
- Since `tax-document/0017` a corrective document takes its number from the
  same series, and inside the lock its refund's correction is looked for
  through `documentIdsOfRefundQuery`. Since `tax-document/0018` a cancel
  reads the payment's documents again through
  `documentsBesideDocumentQuery`.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > starts a year at 1`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > goes one above the larger of the synced serial and the one kept on the device`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber > reads as the year and a six-digit serial`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > createTaxDocumentId > is one id per device, year and serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two devices number from one series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device numbers in the order it issues and restarts at 1 in a new Prague year`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device whose app database was emptied never reuses a serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two accounts on one device number apart`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two issuers running at once on one device take two serials`
