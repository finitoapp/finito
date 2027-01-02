# 0043 Cash above the goods in whole crowns is always the tip

Status: accepted
Date: 2026-12-22

## Context

A CZK cash total is rounded to the whole crown (see payment/0002), and EET
records the amount actually received (GFŘ seminar for developers, slide 59).
Cash received in whole crowns is recorded in whole crowns, and a card
payment to the haléř (GFŘ guideline on the EET act, version 2.0, page 26,
written for the first EET).
A tip that is an employee's income is not a reported sale (slide 65). When
it is paid in one payment with the meal, the part that is the tip need not
be recorded, though the whole amount may be (the same guideline, page 10).
A cash payment with a tip is rounded as a whole, so the tip chosen and the
cash received rarely leave goods in whole crowns.

payment/0003 made the cash above the goods the tip only on a payment that
already had one. On any other it stayed goods, a document called it
"Přeplatek", and Finito's Paid screen offered it back as change, the cash
rounding of a few haléř included. The merchant decided on 2026-12-22 that
what a customer gives above the rounded charge is a tip.

## Decision

When a payment is settled in cash with a received amount, its
goods are its amount less the tip, rounded to the whole crown, 50 haléř up,
and its tip is the rest of the cash received. While tips belong to employees
the sale reports those goods. While they belong to the business it reports
the whole cash received, with that tip as its reported tip. A refund of goods
is limited to those goods and the tip refund returns that tip, whose
reversal covers no more than it returned. This holds whether or not a tip
was chosen before paying. The cash rounding is never a tip and never change
to hand back. "Cash received" is what the business keeps, not the note the
customer handed over: no screen asks for the note or works out the change,
and the cash tab names the tip the entered amount brings.

## Alternatives considered

A field for the note handed over, with the change worked out from it. The
merchant does not want it. Keeping the change left without a tip in the
goods (payment/0003): the same coins were a tip or a sale by whether a tip
had been chosen first.
Taking the chosen tip off the cash received, as before. A 58.28 payment with
a 2.78 tip paid with 58 reported 55.22, so the rounding came off the goods
and a cash sale reached EET in haléř. Keeping the goods exact and the rest
as the tip, which would report 55.50 for a cash sale. Reporting the whole
cash received while tips belong to employees, which the guideline allows
but which is what tips that belong to the business already do.

## Consequences

Both apps take the rounded charge and a larger amount behind a second button
(design/0023); Finito also changes the tip on its own screen (payment/0049).
The payment detail shows the tip received, which can differ from the tip
chosen. Change the customer leaves goes to the tip: while tips belong to the
business the sale still reports all of it (slide 59), while they belong to
employees it is left out. A cash payment settled
before the received amount was recorded keeps the tip chosen. A sale created
before this rule reports the tip chosen, and only the part refunded is
reversed: one that reported the change left as goods sends no storno for it
when it is refunded as the tip. The tip is derived when read, so a payment
settled before this rule shows its change left as the tip as well.

The statistics, the sales list and a bill's detail count the tip received,
and the expected cash counts the cash received, rounding included. A payment
settled more than once counts its transactions there, without the change
left, as no one method can be told to hold it.

## Enforced by

- `packages/core/src/modules/payment/payment-cash-utils.test.ts > deriveReceivedTipAmount > takes $tipReceived as the tip of $amount with $tip tip and $received received`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > reports the goods in whole crowns when cash takes part of the tip`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetSale > leaves the change left in cash out as a tip while tips belong to employees`
- `packages/core/src/modules/eet/eet-actions.test.ts > createEetReversal > reverses no more of a tip than its refund returned`
- `packages/core/src/modules/sales-stats/sales-stats-queries.test.ts > cash received (payment/0043) > $name counts the tip as deriveReceivedTipAmount does and the cash as received`
- `packages/core/src/modules/refund/refund-actions.test.ts > refunds of a payment with a tip > split cash into the goods in whole crowns and the tip`
- `packages/core/src/modules/refund/refund-utils.test.ts > deriveRefundableTipAmount > offers the tip the cash brought above the goods in whole crowns`
