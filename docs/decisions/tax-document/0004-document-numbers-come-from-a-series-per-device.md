# 0004 Document numbers come from a series per device

Status: accepted
Date: 2026-12-03

## Context

A tax document needs an evidenční číslo (ZDPH § 29 odst. 1 písm. e)). The
Act does not define it: it must be unique for the merchant, and a merchant
may number in several series.

Devices issue offline. A counter shared by the account cannot give unique
numbers there: `paymentLastNumber` is a last-write-wins singleton, and two
offline devices get the same payment number from it. The device's identity
can carry the uniqueness, since no two devices share an id.

One device can have two writers, because every browser tab runs the app's
jobs under the same device id. And a device's app database can be removed
before its documents synced.

## Decision

- Each device has a 4-character **series code** in Crockford base32, the
  first 20 bits of a hash of its device id (`deriveSeriesCode`), stored on
  its synced `device` row as `documentSeriesCode` when it first issues.
- When two devices of the account hold one code, the one with the later
  device id derives another with a salt for its next documents, and the
  earlier one keeps its code (`seriesCodeToIssueWith`).
- The serial is one above the larger of two numbers: the largest serial of
  this device's synced documents for the year, and the last serial this
  device kept in its device database (`taxDocumentSerial`, not synced, per
  account and year). The kept serial is written before the document row.
- A number reads `CODE-YYYY-NNNNNN`, such as `K7QM-2027-000042`, every part
  of a fixed width, so it stays unique when a buyer strips the dashes. The
  year is the year of issue in Europe/Prague, and each year starts at 1.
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

- **One counter for the account.** Two offline devices take the same number.
- **The serial from the synced rows alone.** A device whose app database
  was removed before its documents synced would give their numbers again.

## Consequences

- A device that kept a serial and failed before the row was written skips
  that number. A series can have a gap, and never a number given twice.
- Two devices derive the same code offline with one chance in a million per
  pair. No row is lost, since the row id comes from the device id. Numbers
  already issued under the shared code stay as they are, because no
  document changes.
- The number says nothing about the order across devices.
- EET keeps receiving the payment's id as its pořadové číslo, not the
  document's number: the sale is often created before the document and
  exists where documents are off.
- Since `tax-document/0017` a corrective document takes its number from the
  same series, and inside the lock its refund's correction is looked for
  through `documentIdsOfRefundQuery`. Since `tax-document/0018` a cancel
  reads the payment's documents again through
  `documentsBesideDocumentQuery`.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > deriveSeriesCode > gives a device four Crockford characters that never change`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > deriveSeriesCode > gives another device and another salt another code`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > chooseSeriesCode > takes the device's own code while no other device holds it`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > chooseSeriesCode > derives a different code when another device holds the first one`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > seriesCodeToIssueWith > derives a code for a device that holds none`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > seriesCodeToIssueWith > keeps the code the device holds`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > seriesCodeToIssueWith > of two devices that hold one code, the later one derives another and the earlier one keeps it`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > starts a year at 1`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > nextSerial > goes one above the larger of the synced serial and the one kept on the device`
- `packages/core/src/modules/tax-document/tax-document-number-utils.test.ts > formatDocumentNumber > reads as the series code, the year and a six-digit serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two devices number from two series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device numbers in the order it issues and restarts at 1 in a new Prague year`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > a device whose app database was emptied never reuses a serial`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two accounts on one device number apart`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: numbers > two issuers running at once on one device take two serials`
