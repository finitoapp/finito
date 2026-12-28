# 0027 The home page acts out what the app does, while it is in view

Status: accepted
Date: 2026-12-23

## Context

Of Finito's home page only the printer moved (landing/0026). The other blocks
showed a result, a receipt on a phone or a file for the accountant, and left
to the text how it came to be. The owner asked on 2026-12-23 for more
animations that explain, such as scanning the digital receipt.

## Decision

- **An animation shows how the thing beside the text is done**, never
  decoration of its own:
  - the customer's phone frames the QR code, offers its link and opens the
    receipt,
  - the pointer presses the export for the accountant and the file comes out
    of the button and fills in,
  - a card is held to the phone and the payment is received (gone with its
    band, landing/0030),
  - a finger taps what the phones in the ways of selling are pressed on, and a
    line scans the payment's QR code.
- **A scene plays only while it is in view.** It starts once two fifths of it
  are, holds its first frame until then, and starts over on the next visit.
- **It ends on the result, which is what a page without motion shows.**
  Whoever asks their system for reduced motion gets the receipt open, the file
  filled in and the payment received.
- **What only a scene draws is hidden from a screen reader**: the camera, the
  pointer, the card, the taps. The result keeps its description.
- **Scenes are drawn over the app's own screenshots.** The taps' places are
  marked on Finito's (`mockupMarks`); Payky's phones have none. Narrowed by
  landing/0029: the ways of selling play a picture per tap, whose places come
  with the pictures.

## Alternatives considered

Videos: rejected, they weigh more, need one per language and appearance, and
age with every change of the app's look.

Playing a scene with its block's fade-in, as the printer did: rejected, that
starts at the first pixel in view, and the export would be over before anyone
saw it.

## Consequences

New mockups with another layout need their taps marked anew, as the QR card
and the check already do. The export button's place is in `landing-scenes.css`.

## Enforced by

- `apps/landing/src/features/landing/landing-effects.test.ts > nextSceneRun > a scene plays from when it is well in view until it has left, and then from the start`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > acts out the scan and the export on its home page, held until in view`
