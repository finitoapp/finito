# 0050 The extra of a transfer staff confirm by hand is a tip

Status: accepted
Date: 2026-12-29

## Context

A customer scans the bank QR for 750 crowns, changes the amount in their bank
to 800 and says to keep the rest, or says nothing. Staff see 800 on the
account and could only confirm the transfer, which recorded 750. The 50 was in
no tip, no statistics and no EET sale. With a connected bank the 800 did not
match the payment either, and stayed unpaired.

## Decision

Staff can say how much arrived when a customer sent more than the charge. The
payment is rewritten as a tip charged on top is (payment/0018): its goods stay,
its tip becomes the amount that arrived less the goods, a tip chosen before the
payment included, and its amount becomes what arrived. The bill is paid, not
overpaid.

- Confirming without an amount records the charge, in one press as before.
- Less than the charge is refused with `TransferReceivedBelowCharge`: a smaller
  transfer is a debt, not a tip.
- Nothing is rounded, a transfer is not cash.
- It is offered with tips switched off too. That setting hides the question
  before the payment, and this tip comes without one.
- A tip above the share the account confirms (payment/0036) is asked about.

The payment's amount and tip are written with every transfer confirmed by hand,
unchanged ones too, which payment/0018 skips for an outside system. Two devices
that confirm the same transfer before they sync then leave the payment and the
money staff recorded equal, as the later one said.

The amounts agree with the bank's record, so a connected bank pairs the
transfer whether it lists it before or after, as long as the sync still
downloads it, and it counts once (payment/0047).

## Alternatives considered

- **Record 800 against 750 and resolve the overpayment later.** Staff are there
  and know what the money is. They would be asked again.
- **Ask for the tip.** Staff read 800 in the bank and would have to subtract.
- **An amount field that is always there**, as Payky had for cash until
  design/0023. A transfer nearly always has the exact amount.

## Consequences

A larger transfer sent by mistake is not a tip. Staff confirm the charge and
return the rest from the bank. The app does not offer the tip by itself when a
connected bank lists a larger transfer: it stays unpaired until staff say so.
Pairing it by hand in Accounting instead leaves the payment as it was, and the
extra is an overpayment, also when staff were confirming the larger amount at
the same time.

Two rare cases leave the payment and its money apart, for staff to settle:

- A device confirms another amount after the bank's record replaced the first
  confirmation, which it has not seen. The bank's amount counts, and the
  payment reads over- or underpaid.
- A card attempt of unknown outcome is approved after the transfer was
  confirmed. The approval is recorded as the payment's amount, the tip of the
  transfer included, because the terminal's own amount is not kept.

Devices that have not synced can differ further. All of it needs two answers
about one payment:

- EET holds the answer of the device that reported first. A later one changes
  the payment and its money, never the sale already created, so the two differ
  by the tip.
- An app older than this decision that confirms the exact transfer afterwards
  leaves the payment with the tip and its money without it, and the bill reads
  underpaid and open again. Every device needs the update.
- A payment settled a second time by another method is valued by its rewritten
  amount, so the excess offered for a refund can be higher than what came in by
  the tip. With cash beside the transfer the tip is read from the cash, and the
  transfer's is not counted.
- Confirming the exact transfer on a device that has not seen Qerko take the
  payment takes Qerko's tip off it, and the payment reads overpaid by that tip
  too.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > a transfer of $received for a charge of $charge with a tip of $tip pays $paid with a tip of $paidTip`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > refuses a transfer smaller than the charge`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > a larger transfer staff took a tip from (payment/0050) > counts once when the bank lists it $name the confirmation`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > a larger transfer staff took a tip from (payment/0050) > counts once when it was paired by hand while staff were confirming it`
- `packages/core/src/modules/reconciliation-claim/repeated-transfer.test.ts > a larger transfer staff took a tip from (payment/0050) > a confirmation that had not seen it leaves the payment and its money equal`
- `apps/web-app/e2e/payment-iban.spec.ts > pay with IBAN: a larger transfer is confirmed with its extra as the tip`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: extra money > reports $reported of an 800.00 transfer for 750.00 while tips belong to $tipOwner`
