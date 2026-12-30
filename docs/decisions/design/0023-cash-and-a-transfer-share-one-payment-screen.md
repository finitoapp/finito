# 0023 Cash and a transfer share one payment screen, which asks for an amount only when more came

Status: accepted
Date: 2026-12-30

## Context

Staff confirm by hand that money came in two ways, cash and a bank transfer,
and the two screens neither looked nor worked alike. The cash screen opened
on a field with the amount received, prefilled (payment/0001), though nearly
every payment needs no answer. Staff who typed the note there, 1 000 for a
750 sale, recorded a tip of 250 nobody gave, and where tips belong to the
business EET got 1 000. Finito then dropped the field (payment/0049) and could
record more only by charging another payment, Payky kept it. The button that confirms stood in the middle of the
screen for cash and at its bottom for a transfer. In Payky it was large and
orange for cash, small and quiet for a transfer. On a wide window the QR code
left no room for all the buttons under it.

## Decision

In both apps cash and a transfer share one screen. This narrows payment/0002,
which prefills the cash received, payment/0049, by which a tip is only ever
changed before the money comes, and design/0022, which hides a transfer's
cancel under "⋯".

- **The usual payment asks nothing.** One press, "I received the cash" or "I
  received the transfer", records the charge, for cash rounded as payment/0002
  has it. When the rounding changes the amount, the screen says how much cash
  to take and what the exact charge is.
- **More money is typed behind the second button**, "I received more cash" or
  "I received more on the account". Both open one dialog, which asks for the
  whole amount and shows the tip it makes before staff confirm. For cash that
  is what the business keeps, without the money given back, in CZK in whole
  crowns. For a transfer it is what arrived.
- **What is typed above the charge is always the tip**, never an overpayment
  (payment/0043, payment/0050). The button is there with tips switched off
  too, since it corrects the payment. An amount below what the first button
  records is refused. A tip above the account's limit is asked about
  (payment/0036), and an answer given after the payment was settled another way
  records nothing.
- **Before the money comes, the tip itself is changed**, in Finito under the
  amount (payment/0049): the customer gets another code for another amount. The
  second button is for money that has already come, whose payment must not be
  charged again.
- **Three buttons in one place.** They stand at the bottom, out of the scroll,
  as wide as the box above them and equally high. Only the first has the
  primary look, with the icon of its method. The third cancels the payment.
- **Cancel is there for every method.** Bitcoin, a card, Qerko and Cashu have
  no button that confirms by hand in this place, so cancel stands there alone,
  as wide and as high. A transfer's details in Finito open from "More
  information" under the QR code.
- **One box above them**: the QR code, or for cash what to take. The code gives
  way to a low window, down to 200 px, and only then does the content scroll. A
  code being prepared, or one that failed, shows in the box, so no button
  moves. Payky keeps its own colours, and the QR formats and bank details under
  the code.

payment/0043 and design/0020 stand: no screen asks for the note or works out
the change, and the Paid screen has none to give. The tip an amount brings is
named in the dialog, where payment/0043 has the cash tab name it.

## Alternatives considered

- **Keep the field and rename it.** It would still ask at every payment.
- **Ask for the note and work out the change**, behind the second button.
  Giving change back is the usual cash payment, so staff would open the dialog
  at most of them.
- **Ask for the tip**, alone or in a field beside the amount. Staff read 800 in
  the bank or count it in the hand and would have to subtract.
- **Offer the second button only with tips switched on.** Staff could then
  record less than they have.
- **The buttons right under the methods, the QR code below them.** They would
  keep their place too, but the button that ends the step would come before the
  code that starts it, far from the thumb.
- **"More information" as the third button of a transfer in Finito**, with the
  cancel in its dialog. It kept a press meant for the details off the cancel,
  but whoever looked for the cancel did not find it where cash has it.

## Consequences

- The cashier works out the change. The first button records the charge, so a
  mistake costs the drawer and never changes what EET gets.
- Both first buttons stand in one place, so staff can confirm the wrong method.
  The icon, the text and the box tell them apart. Finito can correct a transfer
  to cash afterwards (payment/0046), not cash to a transfer.
- A small note typed instead of what is kept is not asked about: 500 for a 450
  payment shows a tip of 50 and is recorded as 500.
- On a wide window the QR code is smaller than it was.
- Both apps read the typed amount with `readReceivedAmount` in
  `packages/app-shared`.

## Enforced by

- `apps/web-app/e2e/payment-received.spec.ts > cash: 800 for a bill of 750 is a tip of 50 with tips switched off`
- `apps/web-app/e2e/payment-received.spec.ts > transfer: 800 for a bill of 750 is a tip of 50 with tips switched off`
- `apps/web-app/e2e/payment-received.spec.ts > cash: 1000 typed for 750 is asked about and corrected to 800`
- `apps/web-app/e2e/payment-received.spec.ts > transfer: 1000 typed for 750 is asked about and corrected to 800`
- `apps/web-app/e2e/payment-received.spec.ts > cash: agreeing to a tip after the payment was settled records nothing`
- `apps/web-app/e2e/payment-received.spec.ts > transfer: agreeing to a tip after the payment was settled records nothing`
- `apps/web-app/e2e/payment-received.spec.ts > cash: a dialog closed with 800 typed leaves one press recording 750`
- `apps/web-app/e2e/payment-received.spec.ts > transfer: a dialog closed with 800 typed leaves one press recording 750`
- `apps/web-app/e2e/payment-received.spec.ts > cash names the rounded amount only when it differs from the charge`
- `apps/web-app/e2e/payment-received.spec.ts > the three buttons keep their place when the method is switched`
- `apps/web-app/e2e/payment-spark.spec.ts > cancel keeps its place for bitcoin`
- `apps/web-app/e2e/eet.spec.ts > a cash sale is reported as the cash received`
- `packages/app-shared/src/received-amount.test.ts > readReceivedAmount > takes what is above the charge as the tip, by %s`
- `packages/app-shared/src/received-amount.test.ts > readReceivedAmount > refuses %s of '%s' and keeps the payment's tip`
- `packages/app-shared/src/received-amount.test.ts > readReceivedAmount > leaves a part of a crown out of cash`
- `packages/app-shared/src/received-amount.test.ts > readReceivedAmount > takes 79 crowns at least for 78.90 in cash, given '%s'`

Finito's Maestro flows under `apps/native-app/e2e/flows/payment-received/`
walk the same rules. They cannot read a position, so review keeps its buttons
in place.
