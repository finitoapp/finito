# 0010 Money no sale holds is listed held back, and booked only once it is returned

Status: superseded by closing/0021
Date: 2026-12-10

## Context

A sale is a settled payment (closing/0002). Some money comes to a payment
that never settles. A customer can pay part of the amount, or money can
come after the payment was canceled, which is a cancellation collision
(payment/0004). No closing took this money and none listed it, so it went
missing from the accountant's view. A review (2026-12-10) also found that
a refund of such a payment was booked as a negative movement with no
positive one beside it. The user decided (2026-12-10) that unresolved money
is listed, never booked.

## Decision

- **Unresolved.** A payment's money is unresolved when all of these hold
  (`unresolvedOf`):
  - no entry holds its sale;
  - it is not settled;
  - money came to it.

  The reason is `canceledWithMoney` when the payment was canceled and never
  confirmed paid, otherwise `underpaid`.
- **Listed, never booked.** While its refunds have returned less than the
  money that came, the money is held back under the sale's key, with
  goods 0, no VAT and its parts per transaction. Each of its refunds is held
  back with the same reason. The closing lists them in
  `ClosingContent.heldBack`. The Closings tab, the export and the payment's
  detail name the reason: "nedoplaceno" or "zrušeno, peníze přišly".
- **Returned.** Once its refunds have returned all of the money, each claim
  closes as extra money, and each refund as a refund of money above the
  goods (goods 0, no VAT). The closing then holds the money in and the
  money out together.
- **Booked once.** Money a closing booked as extra money, and refunds it
  booked, stay out of what is weighed afterwards (`unbookedClaimsOf`).
  When more money comes to the payment, only the new money is held back,
  and only refunds no closing took count as returning it.
- **A payment's detail** shows its closing line for a paid payment and for
  any payment money came to. Money that was returned and booked shows as
  "vrácené peníze" with the closings that booked it.

## Alternatives considered

- **Book the money as extra money at once**: the business would declare
  money it may still return, and an underpaid sale that is later paid in
  full would then close as a sale too.
- **Leave it out of closings**: that is the gap this decision closes.

## Consequences

- Money that stays unresolved stays on the Closings tab until the payment
  is paid in full or the money is returned.
- A payment paid in full later becomes a settled sale, and its earlier
  money is part of the sale. Nothing was booked before, so nothing is
  corrected.

## Enforced by

- `packages/core/src/modules/closing/closing-actions.test.ts > unresolved money (closing/0010) > an underpaid payment's money is held back and listed, its refund with it, until all of it came back`
- `packages/core/src/modules/closing/closing-actions.test.ts > unresolved money (closing/0010) > money that came to a canceled payment is held back and listed`
- `packages/core/src/modules/closing/closing-actions.test.ts > unresolved money (closing/0010) > money booked once all of it came back stays out of what is held back when more comes`
