# 0036 The staff can type the total the customer pays, and what is above the order is the tip

Status: accepted
Date: 2026-12-02

## Context

The tip step was made for a screen turned to the customer, who picks a
percentage, a fixed tip, their own or none. In many Czech cafés and pubs the
screen is never turned: the staff say "180", the customer answers "make it
200", and the staff type 200. Competing terminals let the account choose
first who enters the tip and then set what that way needs. A total typed by
hand on a card terminal can carry a zero too many, and 2,000 charged for a
180 order is a refund and an apology.

## Decision

The account chooses who enters the tip, the customer or the staff
(`appSettings.tipEntry`, the customer while it is unset). While the staff do,
the tip step is a keypad that stands at the order: the staff type the total
the customer says they pay, the order is the payment's goods and the rest is
its tip, and a total below the order is refused. Above the keypad it offers
up to four rounded totals to tap (`suggestRoundedTotals`), unless the
account switched them off (`tipRoundUpEnabled`). A tip above a share of the
order the account picks, 20, 30 (the default) or 50 percent, or never
(`tipConfirmAbovePercent`), is confirmed before it is charged. Each setting
is its own nullable column, written alone, so two devices changing two of
them keep both. Only Finito offers the staff's entry for now; the web app
keeps the customer's tip step whatever the account chose.

## Alternatives considered

A third choice, picked at every payment. Left out until someone asks: one
more tap on every payment for a choice a café makes once. Asking about a
high tip inline, by relabelling the charge button as the mockup did: a
button that still charges in one tap catches no typo, so it is a dialog.
Rounded totals of fixed steps (10, 50, 100 crowns): they fit crowns and not
euros, so the steps follow the order's size instead.

## Consequences

The customer's presets are hidden while the staff enter the tip, and kept.
A cash payment takes the total the staff typed, rounded, as the cash received
(payment/0049), so payment/0043 still takes the tip from it. The same keypad
changes the tip of a payment that waits for money, whoever enters the tip
(payment/0049). Rows written before
the columns existed read as the customer's entry, rounded totals on and the
default share.

## Enforced by

- `packages/core/src/modules/app-settings/app-settings-tips.test.ts > readTipEntrySettings > lets the customer type the tip until the account chooses`
- `packages/core/src/modules/app-settings/app-settings-tips.test.ts > readTipEntrySettings > reads the staff's entry as stored and refuses an unknown one`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > updateTipEntrySettings > writes only the tip entry fields it is given`
- `packages/core/src/modules/payment/payment-tip-utils.test.ts > suggestRoundedTotals > offers $totals above an order of $amount`
- `packages/core/src/modules/payment/payment-tip-utils.test.ts > isTipAboveConfirmLimit > asks about a tip of $tipAmount on 18000 above $percent %: $above`
