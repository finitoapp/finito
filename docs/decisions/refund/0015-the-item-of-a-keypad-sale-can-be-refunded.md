# 0015 The item of a keypad sale can be refunded

Status: accepted
Date: 2026-12-09

## Context

refund/0014 lets staff refund chosen items while no other payment of the
bill has a claim, since only then are all of the bill's lines that payment's
own. The refund screen and `refundPayment` also asked for a bill, because a
payment without one had no lines.

A keypad sale of an account that asks for VAT rates now keeps one sold item
with its name and rate as a line of its payment (payment/0038). That line is
the payment's own: no other payment shares it. Refused as an item, the sale
could only be refunded by amount, and a refund by amount names its items on
the corrective document only when it returns all the document lists or a
part of its only item (tax-document/0017). The law does not ask for the items there while the
document points at the original, but the merchant's books and an audit read
them.

## Decision

Staff can refund the item of a keypad sale as an item, as a line of a bill's
only payment is refunded. Its corrective document lists the item under the
name and at the rate the sale kept. A bill paid by several payments is still
refunded by amount only (refund/0014), and so is a keypad sale that kept no
line.

## Consequences

Each line of a keypad sale (payment/0040) has quantity one, so its item
comes back whole. A part of it is refunded by amount, and that corrective
document names the item as a part (tax-document/0017).

## Enforced by

- `packages/app-shared/src/refund-form.test.ts > refund availability (refund/0014, 0005) > offers the items of a payment unless another payment of its bill has a claim`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a keypad sale's item is refunded as an item and listed on its corrective document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > refunds one line of a keypad sale on its corrective document`
- `apps/web-app/e2e/vat-rate-at-sale.spec.ts > a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale`
