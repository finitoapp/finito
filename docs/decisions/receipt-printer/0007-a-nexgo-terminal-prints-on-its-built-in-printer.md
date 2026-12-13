# 0007 A NEXGO terminal prints on its built-in printer unless staff chooses a Bluetooth one

Status: accepted
Date: 2026-12-13

## Context

Finito already runs on the NEXGO N92, the card terminal Comgate and
SwitchioPay hand out (`settings/0008`). The N92 has a 58 mm thermal printer
of its own. Comgate lets an app on the terminal use its peripherals,
the printer included, through the NEXGO SDK
(<https://apidoc.comgate.cz/en/terminaly/vyvoj-aplikace>). The SDK draws
text itself, through an Android typeface into a bitmap, so it prints Czech
and Slovak letters without a code page. Comgate's CloudPOS REST API has no
print endpoint: only an app running on the terminal itself reaches the
printer. Until now Finito printed only on a Bluetooth printer paired with
the phone (`receipt-printer/0001`).

## Decision

On a device whose own printer answers (`isBuiltInPrinterAvailable`, asked
once per start), no printer chosen means that printer: the device setting
stays empty, and the read (`withBuiltInPrinter`) puts the terminal printer in
its place. Nothing is written, so a terminal that ran Finito before prints on
its own printer as soon as it updates. A Bluetooth printer staff chooses on
Settings → Printer is stored as before and wins; removing it, or choosing
"Terminal printer", empties the setting again. The built-in printer has no
Remove, no characters to choose and no Goojprt switch, and its test page
prints one sample with diacritics. The page asks for Bluetooth only once
staff opens "Other printer".

A print stays a press of Print, never by itself after a payment
(`tax-document/0011`). The built-in printer takes the same print rows as a
Bluetooth printer, wrapped at 32 columns, and draws them in its own
typeface; it reports when it is out of paper, too hot or busy.

## Alternatives considered

- **Storing the built-in printer as the device's choice**, at the first
  start on a terminal. It needs a migration or a "chosen already" flag, and
  a terminal would print nowhere until it ran.
- **Printing on the terminal from a phone** through Comgate's REST API,
  which has no print endpoint.
- **Printing automatically after a payment.** Rejected, as for every
  printer (`tax-document/0011`).
- **Extending the Bluetooth module** with the NEXGO SDK. The SDK belongs to
  one maker's terminals, so it lives in a module of its own
  (`modules/finito-nexgo-printer`).

## Consequences

- A phone beside a terminal still needs a Bluetooth printer; the terminal's
  printer serves only Finito running on the terminal.
- On the terminal, "no printer" cannot be chosen. Print is offered on every
  document there, which costs nothing since nothing prints unasked.
- The receipt SwitchioPay prints for a card payment is Switchio's to turn
  off, outside Finito.
- The PAX A920Pro's printer is not covered.
- Only the N92's own APK, `finito-nexgo-n92.apk` for the Switchio Store,
  carries the proprietary NEXGO SDK. Finito from Google Play has no built-in
  printer on any device and prints on an N92 only over Bluetooth
  (`docs/finito-deployment.md`).

## Enforced by

- `apps/native-app/src/platform/receipt-printer.test.ts > withBuiltInPrinter > reads no printer chosen as the built-in printer on a device that has one`
- `apps/native-app/src/platform/receipt-printer.test.ts > withBuiltInPrinter > leaves no printer chosen on a device without a printer of its own`
- `apps/native-app/src/platform/receipt-printer.test.ts > withBuiltInPrinter > keeps a chosen Bluetooth printer over the built-in one`
- `apps/native-app/src/platform/receipt-printer.test.ts > printOnReceiptPrinter > sends the built-in printer every section's rows, an image as base64 dots, and no ESC/POS over Bluetooth`
- `apps/native-app/src/platform/receipt-printer.test.ts > receiptPrinterFailureOf > reads the built-in printer's %s as %s`
- `packages/core/src/integrations/escpos/receipt-printer-test-page.test.ts > receiptPrinterTestPage > prints one sample with diacritics on a built-in printer, no characters to choose from`
