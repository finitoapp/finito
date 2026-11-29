# 0005 The PWA connects over Bluetooth LE first wherever the browser offers it

Status: accepted
Date: 2026-11-29

## Context

Finito's PWA printed over Web Serial only. On a Mac, Chrome runs a fresh
service discovery before every serial connection, the DIR-E58V never answers
it, and the print fails after 10 seconds. The DIR-E58V also takes ESC/POS
over Bluetooth LE, on the service `18F0` that many cheap thermal printers
share, and Web Bluetooth reaches it with no discovery step. On a phone with
Chrome for Android, the DIR-E58V printed well over Bluetooth LE and badly
over the serial port. Chrome, on a computer and on Android, forgets a site's
Bluetooth LE devices on reload unless "Use the new permissions backend for
Web Bluetooth" is on in `chrome://flags`.

## Decision

Where the browser has Bluetooth LE, Choose printer uses it, on a computer and
on Android alike, and Connect another way uses the serial port. Where the
browser has only one of the two, the page offers only that one. A device
keeps one printer: choosing one either way forgets the printer chosen the
other way, and a print goes the way its printer was chosen, which the stored
address records. Without the flag, the first print after a reload opens the
browser's picker. The page recommends the flag and offers its address to copy
while the chosen printer is reached over Bluetooth LE, or with no printer
chosen while Bluetooth LE comes first, and the browser does not remember
Bluetooth LE printers.

## Alternatives considered

Both ways as equal buttons, which sends staff on a Mac into the failing
serial port half the time. The serial port first on Android, where Chrome
remembers a granted port, which sends staff into the way that printed badly.
Trying one way and falling back to the other at print, which costs a
10-second failure first on a Mac. Choosing the way per printer model, which
needs a list of models the app cannot know.

## Consequences

Without the flag, a computer and a phone ask for the printer once after every
reload, and the hint tells staff how to stop that. A printer without the
`18F0` service prints over Connect another way, so not from a Mac. Each print
connects and disconnects, so another device can print on the same printer
next.

## Enforced by

- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > offers Bluetooth LE first on %s and the serial port as the other way`
- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > offers only the way the browser has`
- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > prints the way the printer was chosen`
- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > choosing over Bluetooth LE forgets the granted serial ports`
- `apps/native-app/src/platform/receipt-printer.test.ts > in a browser > choosing over the serial port forgets the Bluetooth LE printers`
- `apps/native-app/src/platform/receipt-printer-web-bluetooth.test.ts > printOverWebBluetooth > opens the picker before anything else when the browser does not remember printers`
- `apps/native-app/src/platform/receipt-printer-web-bluetooth.test.ts > printOverWebBluetooth > writes exactly the bytes given in chunks of at most 180 and disconnects`
