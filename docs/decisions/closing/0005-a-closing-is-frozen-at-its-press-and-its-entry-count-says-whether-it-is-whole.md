# 0005 A closing is frozen at its press, and its entry count says whether it is whole

Status: superseded by closing/0021
Date: 2026-12-10

## Context

What the accountant posts must not change when a row is edited or synced
later, as a document's content does not (tax-document/0006). Evolu syncs
rows one by one, so a device can hold a closing before all its entries.

## Decision

- **Frozen.** Each entry freezes its movement in `contentJson`
  (`ClosingEntryContentSchema`: moment, day of supply, method, currency,
  signed amount split into goods, tip, rounding and money above the goods,
  the parts per transaction with sats, rate and card codes, the VAT rows,
  the documents, the payment number and the device). The closing freezes
  its own facts (`ClosingContentSchema`: number, period, previous number,
  device, takeover, `tipOwner` and `bitcoinOwner` as read at the press, the
  entry count and totals, the held-back movements, the cash movement, the
  owner's deposits). Both are append-only: a newer app adds fields.
- **Stored once.** Totals by method, VAT per rate and day of supply, per
  device and the document range are computed from the entries
  (`closingTotals`), the cash movement through the statistics'
  `expectedCash`.
- **Whole.** A closing whose synced entries are fewer than its
  `entryCount` is still syncing (`isClosingWhole`): it is not the closing
  device's last word, and the press waits for it, unless the owner presses
  through (closing/0001). A closing whose content this app cannot read is
  not whole either, since its entry count is unknown; an opening holds no
  entries and is always whole.
- **One writer.** Only `closing-actions.ts` writes the three closing tables,
  every write names the owner, and nothing ever updates a closing or an
  entry after its press.

## Alternatives considered

- **Membership only inside the closing's JSON**: "unclosed" would need
  every closing parsed, and a forgotten month makes one huge JSON value.

## Consequences

- A closing made by mistake is never undone; it only splits the period.
- Counted cash can be added later as new content fields without touching
  old closings.

## Enforced by

- `packages/core/src/modules/closing/closing-utils.test.ts > isClosingWhole > a closing whose content cannot be read is not whole, and an opening has nothing to wait for`
- `packages/core/src/modules/closing/closing-isolation.test.ts > the closing tables are isolated > only closing-actions.ts writes them`
- `packages/core/src/modules/closing/closing-isolation.test.ts > the closing tables are isolated > every write names an owner`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the first press writes the opening with the closing`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the serial continues on the device and waits while its last closing has not synced back`
- `packages/core/src/modules/closing/closing-actions.test.ts > closeNow > the owner closes anyway when the last closing never syncs, on a serial never given`
