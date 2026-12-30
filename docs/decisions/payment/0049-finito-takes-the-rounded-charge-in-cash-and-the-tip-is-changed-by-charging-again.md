# 0049 Finito takes the rounded charge in cash, and a tip is changed by charging again

Status: accepted
Date: 2026-12-30

## Context

EET records the amount actually received, not the amount charged. A 78.90
CZK bill paid in cash is recorded as 79 CZK when rounded to whole crowns, or
as 80 CZK when the customer does not want the change back (GFŘ seminar for
developers, slide 59). payment/0001 therefore asked for the cash received on
the cash tab. Since payment/0043 whatever is entered there above the rounded
charge is a tip, so the field was a second place to enter a tip, open only
to cash, and staff had to know not to type the note they were handed. The
tip step (payment/0036) asks for the same thing for every method, but nothing
led back to it: a customer who said "make it 200" once the payment was on
screen needed it canceled and charged again. The merchant decided on
2026-12-30 that a tip is entered as a tip only.

## Decision

- A cash sale reports the cash received, less a tip that belongs to
  employees (eet/0005). It is stored on the payment's cash detail, while the
  payment, its claim and the cash register transaction keep the charge.
- **Finito has no field for the cash received.** It takes the charge rounded
  (payment/0002) as received, and the cash tab headlines that amount, with
  the exact one under it when they differ.
- While tips are on, the payment screen says the payment's tip under the
  amount, whatever the method, and pressing it opens the staff's keypad
  (payment/0036) to change it, even where the customer picks the tip in the
  tip step: by then the customer has said what they pay.
- **Changing the tip charges another payment** (`changePaymentTip`): the old
  one is canceled and one for the same goods, with the same frozen lines and
  the new tip, is created in the same batch. An unchanged tip keeps the
  payment. It asks for `sell` like the tip step, not for `discard` like
  canceling, since the sale goes on.
- It is refused for a payment that is paid or canceled, and while the payment
  records money that may be on its way: a card terminal or Qerko attempt, a
  Cashu token being received (`loadPaymentHasOpenAttempt`). An expired
  payment is changed like a pending one.
- A payment paid while the keypad is open closes it and shows Paid. No Bolt
  Card is read meanwhile, since it would pay the amount being changed.
- The canceled payment names the one charged instead
  (`payment.replacedByPaymentId`), and the statistics' canceled payments do
  not count it.

Narrowed by design/0023: cash that was left once it came is typed behind a
second button, in Payky too, which has no field any more. With tips off it is
recorded there as well.

## Alternatives considered

Rewriting the payment's amount in place. The customer may have scanned a QR
code for the old amount already, and an invoice cannot be changed: the money
would arrive for an amount the payment no longer has. As it is, it is claimed
to the canceled payment and staff see it (payment/0004). Keeping the field
under a button for the few haléře left without a tip step: two ways to say
one thing. Opening the tip step the customer sees: the phone is in the
staff's hand and they know the total.

## Consequences

With tips switched off, change the customer leaves is recorded behind the
second button (design/0023). The old payment stays in Payments as canceled, its history saying why, and the new one has a
number of its own. A Bolt Card's withdrawal is recorded nowhere until it
settles, so a tip changed in those seconds is not refused: the money is
claimed to the canceled payment, like that of any code already scanned. A
payment replaced on a device running an older build is an ordinary canceled
one to it.

## Enforced by

- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > changing the tip of an unpaid payment (payment/0049) > cancels the payment and charges the same goods with the new tip`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > changing the tip of an unpaid payment (payment/0049) > keeps the lines the bill had when it was first charged`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > changing the tip of an unpaid payment (payment/0049) > keeps the payment when the tip stays the same`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > changing the tip of an unpaid payment (payment/0049) > refuses a paid, a canceled and a charging payment`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > changing the tip of an unpaid payment (payment/0049) > charges an expired payment again and locks its bill`
- `apps/native-app/src/core/route-access.test.ts > native route access > matches a dynamic segment and prefers the static sibling`
- `packages/core/src/modules/sales-stats/sales-stats-queries.test.ts > signals > a payment charged again with another tip is not counted (payment/0049)`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > reports what was received for $name`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > leaves the tip out of the cash received while tips belong to employees`
- `packages/core/src/modules/payment/payment-actions.test.ts > payment actions > cash received > stores the cash received and keeps the charge everywhere else`
- `apps/web-app/e2e/eet.spec.ts > a cash sale is reported as the cash received`

Finito's cash tab without the field and the way to the keypad and back are
driven end to end by `apps/native-app/e2e/flows/eet/cash-received-reported.yaml`,
which `check:decisions` cannot list. The keypad closing itself and the Bolt
Card reader behind it have no automated test.
