# 0047 The bank's record replaces a transfer staff confirmed by hand

Status: accepted
Date: 2026-12-29

## Context

Staff confirm a bank transfer by hand and FIO's or MONETA's sync then lists
the same transfer. Each recorded a transaction and a claim, so the paid
payment read as overpaid (payment/0007): its money counted twice in the bill,
the statistics and the sales export, and a refund offered an excess nobody
had sent.

## Decision

The bank's claim takes the place of staff's (`replaceConfirmedTransfer`).
Staff's claim is deleted and names the transaction that replaced it
(`replacedByAccountTransactionId`).

- **The sync does it itself** when it claims a payment that staff confirmed as
  paid by a transfer to the same account and of the same amount, however long
  ago. The money was counted before, so the claim closes no bill.
- **Staff do it for the rest.** Finito's payment detail says the payment was
  paid more than once, and offers "It's the same transfer" when one transfer
  is staff's and the other the bank's. It asks to check with the bank first,
  needs `refund` as marking the excess resolved does, and reopens a bill that
  only the money counted twice had closed. After the excess was marked as
  resolved it stays in the detail's menu.
- **Always the bank's record stays**, so two devices that do it at once agree.
  A second transfer the bank lists has no confirmation left to replace, and
  overpays (payment/0007). So does one that comes after the confirmed transfer
  was corrected to cash (payment/0046).
- **Staff confirming a transfer the bank has listed brings nothing**: the sync
  may claim the payment while they enter their PIN.
- **The sale stays where it was.** The bank's claim takes over the moment and
  the device of the confirmation, or keeps its own moment if that is earlier.
- **Documents and EET go on naming staff's transaction**, which is not
  deleted, only left out of the transactions list. A document that names the
  bank's covers the money too.

## Alternatives considered

- **Count the pair once in every query and store nothing.** Which of the two
  counted could change with a claim synced late or with a refund, after a
  document named the other; and every new query had to know the rule.
- **Delete whichever record is spare.** Devices that see different claims each
  delete the one the other keeps, and the money is gone.
- **Only the button.** A shop that does not wait for the bank would answer the
  same question on every such payment, its statistics wrong until then.
- **Repair older payments by a migration.** Staff may have refunded the excess
  or closed the matter some other way; they are asked instead.

## Consequences

- The statistics' "transfers confirmed by hand" counts only those the bank has
  not listed (access/0008).
- A payment's history shows the bank's record, no more that staff confirmed it.
- Payments of the two kinds staff settle keep counting twice until they do.
- A transfer without the payment's symbols is not matched, so it stays
  unpaired beside the payment staff confirmed.
- An older version of the app lists staff's replaced transaction as unpaired.
- Staff are offered no merge of a payment EET holds two sales of
  (payment/0048).
- An excess refunded before the two were merged counts against the goods after
  it, with the corrective document and the EET reversal that brings. The
  confirmation dialog says so.
- Devices that write without seeing each other can still leave, with the money
  right:
  - a correction to cash that another device's sync replaced meanwhile: the
    payment counts the bank's transfer, the cash stays in the transactions as
    unpaired;
  - the bank's claim at its own moment and with no device, when a device that
    never saw the confirmation wrote it last, so the sale may move to another
    day of the sales export, and one from before EET was turned on may be
    offered to EET;
  - a sale renamed after staff's transaction when the bank's claim came first
    and the two were merged between its document and its EET sale: the document
    shows no EET code, and EET may get the sale twice if a device reports it
    offline under the first name.

## Enforced by

- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > a claim of a transfer staff confirmed (payment/0047) > of a $name transfer replaces the confirmation and closes no split bill`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > mergeRepeatedTransfer (payment/0047) > leaves the bank's record, at the moment and on the device of the confirmation`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > mergeRepeatedTransfer (payment/0047) > a second transfer still overpays, and merging again changes nothing`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > mergeRepeatedTransfer (payment/0047) > a correction to cash on another device meanwhile leaves the cash listed`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > confirming a transfer the bank has listed (payment/0047) > that the sync $name meanwhile changes nothing`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > confirming a transfer the bank has listed (payment/0047) > beside $name still counts`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > mergeRepeatedTransfer (payment/0047) > a transfer staff corrected to cash is other money`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > mergeRepeatedTransfer (payment/0047) > reopens a split bill the money counted twice closed, and no bill paid without it`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > documents and EET of a transfer the bank's record replaced (payment/0047) > a refund corrects the document that names the confirmed transfer`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > documents and EET of a transfer the bank's record replaced (payment/0047) > a refund corrects the document that names the bank's`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > documents and EET of a transfer the bank's record replaced (payment/0047) > a refund of the excess corrects the document once the two are one`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > documents and EET of a transfer the bank's record replaced (payment/0047) > EET and the sales export read one sale, named by the confirmed transfer`
- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-utils.test.ts > confirmedTransferOf (payment/0047) > is not %s`
- `packages/core/src/modules/moneta-plugin/moneta-plugin-actions.test.ts > syncMonetaTransactions > a transfer staff confirmed by hand is replaced when the sync lists it, and a second one overpays (payment/0047)`
