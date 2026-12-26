# 0029 The ways of selling play a picture of the app per tap

Status: accepted
Date: 2026-12-26

## Context

In the ways of selling (landing/0028) a finger tapped a finished screenshot
that did not react: the keypad already read 5,90 Kč, and the payment that
followed asked for 249 Kč. The owner asked on 2026-12-26 for a more believable
animation of each way.

## Decision

- **Each way is one real sale in Finito, a picture of the screen after every
  tap.** `bun run docs:sale-ways` drives the app through it in every language
  and writes the pictures with the place of each tap, taken from the button it
  pressed: nothing is drawn or marked by hand.
- **The amounts and items go together within a way**: the typed amount is the
  one paid, the bill's total is the one in the QR code, and of a split table's
  bill the guest's part is paid. Prices are the Czech ones in every language,
  as an account sells in koruna (onboarding/0001).
- **Every way ends with its payment.** An amount: typed, its QR code, received.
  Items: put on the bill by their pictures, the bill looked over, paid. Tables:
  one opened on the floor plan, its bill, split, a guest's part paid. Setting
  the catalog up is not part of a sale and is only told.
- **The QR codes are not payments.** They read "sample, not a payment", in as
  many modules as the app's own, so nobody sends money by the page.
- **The screen changes as the finger comes down**, each picture for about a
  second, a QR code longer, while it is scanned. A short step waits on its last
  picture.
- **Asking for a tip is off in the filmed sales**: the steps' texts say nothing
  of it.
- **Without motion a step shows its last picture**, and only that one has a
  description; the others are for the eye alone.
- Payky's landing keeps one screen per step: its app is not filmed.

## Alternatives considered

Videos: still rejected (landing/0027). The pictures are of the same sales, but
a page without motion or with the scene paused reads them too, and a way's
pictures weigh about 300 kB.

Drawing the changing amount over one screenshot in the page: rejected, it would
be a second, hand-kept copy of the app's screens.

## Consequences

The pictures age with the app's look, as its screenshots do: run the script
together with them. They are 2.4 MB in the repository, 640 px wide, twice what
the page draws.

## Enforced by

- `apps/landing/src/features/landing/landing-sale-ways.test.ts > timeFrames > shows a frame until the tap on it, and a short step's last one longer`
- `apps/landing/src/features/landing/landing-sale-ways.test.ts > timeFrames > takes longer than the shortest step when its frames do`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > plays every step of the ways of selling from the app's own screens`
