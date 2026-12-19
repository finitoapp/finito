# 0001 A closing is made by hand on the closing device, and another device takes closings over

Status: superseded by closing/0021
Date: 2026-12-10

## Context

Finito's merchant needs a closing (cs *uzávěrka*, the Z-report) for the
accountant: one batch per account that holds every movement of the business
exactly once. The data is an Evolu CRDT synced between devices, which
guarantees convergence, not exclusion: two devices that close while apart
both see a movement as unclosed. The user decided (2026-12-10) on one
closing for the whole account, made only by staff's press, never by itself.

## Decision

- **By hand.** A closing exists only when staff presses (`closeNow`); its
  cutoff is the press. Nothing closes at a business day's end.
- **One closing device.** The device of the closing with the highest number
  (`latestClosing`: the year, then the serial) is the closing device; no
  setting names it. The first press makes its device the closing device.
  Another device closes only with the owner's `override`, otherwise the
  press answers `ClosingDeviceIsAnother`; its closing then names the device
  it took over from (`takenOverFrom`) and makes it the closing device.
- **Numbers.** `Z-2027-0001` (`formatClosingNumber`): a series per Prague
  year of the cutoff, the row id from the device, the year and the serial
  (`createClosingId`). The next serial is one above the larger of the year's
  serials among the closings the press reads and the serial the device
  kept, as documents do (tax-document/0004). The device keeps the serial
  before the closing is written, so a crash between skips a serial and
  never gives it twice. A press whose closing id a row here already holds,
  still syncing without its number, is refused (`ClosingIdTaken`).
- **The device remembers.** The device database keeps, per account, the
  last closing the device made and its serial (`closingDeviceState`,
  `keepClosingDeviceState`). While that closing has not synced back whole,
  or the latest closing of any device has not, the press answers
  `LastClosingNotSynced`, so a device whose app database was emptied does
  not close again what it closed before.
- **The owner presses through.** When the closing waited for never comes
  whole (the account removed and added back on a device that kept its
  device database, the closing device lost before all its entries synced,
  a crash between keeping the serial and writing the closing), the owner
  closes anyway: `override`, behind `admin`, skips that wait as it skips
  `ClosingDeviceIsAnother`. The serial still goes on above the kept one
  and every synced one, and a movement that closing takes again is a double
  take closing/0002 corrects.
- **One lock.** The press runs under `lockManager.request` keyed by the
  account and reads through queries no screen keeps loaded
  (`closingsForPressQuery`, the other `*ForPressQuery` and the device
  state's press read), the Evolu tab cache lesson of tax-document/0004, so
  two tabs of one device never take one serial. The preview (`previewClosing`) and the
  press compute the same `planClosing`, so the screen shows what the press
  writes.

## Alternatives considered

- **A closing per device**, as the card batch closure: money matched by
  itself and payments of the CLI have no device, the accountant gets several
  Z-reports a day, and a phone left in a drawer keeps a day open.
- **An automatic closing at the day's end**: the user wants closings by
  hand only, and it would need the closing device running at that hour.
- **A setting naming the closing device**: two devices apart can set it to
  two devices; the latest closing already says it.

## Consequences

- Two devices that each believe they are the closing device while apart
  both close; closing/0002 detects and corrects what both took.
- A movement that syncs in after a press goes into the next closing.
- Two devices that take one serial while apart give one number twice, each
  with its own row id; the owner's override is the only way to get there.
- A press that crashed after keeping its serial leaves a gap in the series
  and the device waiting for a closing that never comes, until the owner
  presses through.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the first press writes the opening with the closing`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > another device closes only when it takes closings over`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the serial continues on the device and waits while its last closing has not synced back`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the owner closes anyway when the last closing never syncs, on a serial never given`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > refuses a closing whose id a row still syncing holds`
- `packages/core/src/modules/closing/closing-utils.test.ts > latestClosing > is the highest number, the year first, and never the opening`
- `packages/core/src/modules/closing/closing-number-utils.test.ts > closing numbers and the start day > a closing number is Z, the year and a four-digit serial`
