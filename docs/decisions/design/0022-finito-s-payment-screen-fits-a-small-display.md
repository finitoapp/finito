# 0022 Finito's payment screen fits a small display

Status: accepted
Date: 2026-12-31

## Context

A bank transfer's screen took 814 dp with a tip and a bank watch, 94 more
than a 360×720 payment terminal shows, so "I received the transfer" stood
half under the display's edge and staff had to scroll at every payment. The
owner asked on 2026-12-31 for a lower screen and picked variant B of the
mockups.

## Decision

- The bar's title names the amount on the payment screen of every method
  ("Pay") and on every tip screen: the customer's choices ("Order total"),
  the custom tip's keypad, and the staff's keypad, when charging and when
  changing the tip ("Customer pays in total"). The amount stands right under it,
  at the same height and size on all of them, so it does not jump on the way
  to the payment. Home's keypad keeps its large amount in the middle.
- A bank transfer's main button shares its row with "⋯", which opens the
  transfer's details and the cancel.
- "Waiting for payment…" is said in those details, not on the page. A
  warning that MONETA does not check the transfer stays on the page, since
  staff then have to check it themselves.
- The bank QR gives way when the display is still too low: it takes the
  height left, down to 240 dp, and only then does the screen scroll.

Narrowed by design/0023: "⋯" is gone. The cancel is the third button at the
bottom, the details open from "More information" under the QR, and the QR gives
way down to 200 dp.

## Alternatives considered

- **The title and the waiting line alone**: still 24 dp too high.
- **The amount in the bar**: 32 dp lower yet, for a bar higher than every
  other screen's.
- **An "i" on the button**: promises help only, while the cancel is there
  too.

## Consequences

Staff see that the app waits for the bank only after opening "More information"
(design/0023). The other methods' QR codes keep the full width.

## Enforced by

- `apps/native-app/src/features/payment-wait/payment-wait-layout.test.ts > the amount stands at one height on the tip screens and the payment screen`
- `apps/native-app/src/features/payment-wait/payment-wait-layout.test.ts > the bank QR takes the height left on the screen`
- `apps/native-app/src/features/payment-wait/payment-wait-layout.test.ts > the page itself speaks of the bank's check only to warn`
