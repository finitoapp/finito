# 0006 Every account is offered the receipt printer where the build can print

Status: accepted
Date: 2026-12-07

## Context

On 2026-11-30 the Printer row under Settings and its page went behind a
switch of the account, `appSettings.receiptPrinterEnabled` (`settings/0009`),
because printing was not ready for every merchant. What it waited for is not
recorded. Print on a document read the same switch (`tax-document/0011`).

`business-identity/0004` offers tax documents to every Czech account in CZK.
A document reaches paper through the receipt printer, so a merchant who
switched documents on would have to find the developers' screen before the
first print.

## Decision

Finito shows the Printer row under Settings, and opens its page, on every
build that can print (`isReceiptPrinterSupported`): the Android app, and the
PWA in a browser that has Bluetooth LE or a serial port
(`receipt-printer/0005`). No switch of the account stands in front of it.
Print on a document is offered wherever this device has a printer chosen
(`tax-document/0011`).

## Alternatives considered

- **Keeping the switch.** Documents and their paper would open in two
  places, one of them a screen for developers.
- **Dropping the column.** A column stays in the table after its feature
  ships to everyone (`settings/0009`).

## Consequences

- Every account sees the Printer row, one that never asked for it and one
  that issues no documents included.
- `appSettings.receiptPrinterEnabled` stays a column that nothing reads. A
  device that chose a printer before its account switched the feature off
  prints again.
- Whatever kept printing from every merchant on 2026-11-30 is not answered
  by this record.

## Enforced by

- `apps/native-app/src/features/shared/use-print-document.test.ts > Print is offered once this device has a printer chosen, and not before`
- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > offers only the way the browser has`
