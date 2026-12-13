# 0001 A device chooses its printer from the devices paired with the phone, and the choice never syncs

Status: accepted
Date: 2026-11-26

## Context

The first printers are portable 58 mm ESC/POS printers that speak Bluetooth
Classic only, with the serial port profile: the DIR-E58V (a probe from a Mac
on 26. 11. 2026) and the Goojprt PT-210 (finitoapp/finito#278). Android pairs
such a printer once per phone, with a PIN from its manual. A Bluetooth
address means nothing on another phone. A cheap printer may announce no
device class, so it cannot always be told from headphones by its class.

## Decision

Finito lists the devices paired in Android's Bluetooth settings, shows the
ones whose device class is a printer, and shows the rest when staff asks for
all paired devices. Staff chooses one on Settings → Printer. The chosen
address, its name and its characters are columns of the device's own
`deviceSettings` row, which never syncs. Finito does not search for printers
or pair them, so it asks only for `BLUETOOTH_CONNECT`, at the first use.

## Alternatives considered

Pairing inside the app, which adds `BLUETOOTH_SCAN`, a discovery screen and
PIN entry for a step done once per phone. A synced app setting, which would
hand every phone of the account an address only one of them knows. Listing
printers only, which would hide a printer that announces no class.

## Consequences

A new phone needs the printer paired in Android first; the printer page says
so and opens Android's Bluetooth settings. Two phones of one café each choose
their own printer. A printer unpaired in Android stays chosen until staff
chooses another; the page says it is no longer paired.

A NEXGO terminal is not limited to its paired devices: while none is chosen,
it prints on its own printer (`receipt-printer/0007`).

## Enforced by

- `packages/core/src/evolu/device-account.test.ts > selectReceiptPrinter > keeps the chosen printer and its characters on this device's settings row`
- `apps/native-app/src/platform/receipt-printer.test.ts > the receipt printer's Android module > asks for Bluetooth connect only, never to scan`
- `apps/native-app/src/platform/receipt-printer.test.ts > listPairedDevices > lists paired devices, naming a nameless one by its address`
