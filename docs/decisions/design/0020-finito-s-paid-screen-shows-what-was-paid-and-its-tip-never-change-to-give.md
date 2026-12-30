# 0020 Finito's Paid screen shows what was paid and its tip, never change to give

Status: accepted
Date: 2026-12-22

## Context

design/0012 put the paid payment's document question (tax-document/0027)
in a sheet over the Paid screen. The sheet dimmed what the cashier needs at
that moment, the amount and the change to give, and it looked blocking
though it was not: closed, it left a second card to reopen it. Answered,
the cashier still had a second step, "next time?" in the same sheet, and
only then the document's own Print and Receipt to phone, so a cash sale
with a printout took three presses after the check.

design/0018 moved the question into the page and kept a "Change to give"
card for cash over the exact charge. The card offered back the cash rounding
(0.10 of a 78.90 payment) and money the sale, the document and EET record as
received. Cash above the rounded charge is the tip (payment/0043).

## Decision

- **The check, the amount and how it came first**, as design/0012 had it:
  the check popping in on its halo (skipped under reduced motion, with a
  confirming haptic), "Paid", the amount paid (for cash the cash received,
  rounded to whole crowns), the methods as chips, the table and time.
- **The tip inside it**: the purchase and the tip as two rows, which add up
  to the amount paid. There is no change to give.
- **The document question in the page, never over it.** Nothing dims the
  screen. The question is the document block itself, titled "Issue a tax
  document?" (or "Report to EET?" while only EET is asked):
  - **Print** (only where a receipt printer is set up) and **Receipt to
    phone** as the two tiles an issued document has (document-link/0008).
    A press answers the question with a document and, once it is issued and
    EET has answered (eet/0023), prints it or publishes its digital receipt,
    as the same press on an issued document would.
  - **Issue only** (**Without printing** while only EET is asked) answers
    with a document and nothing more; **Without document** answers without
    one where the question offers that.
  - **EET is a switch** beside the title, on by default, shown only while
    the question leaves EET to staff; it picks between the question's
    answers with and without EET. A question whose EET follows its policy
    shows no switch.
- **A declined payment says so**, with "Issue a document" behind `confirm`
  as in the payment detail; it opens the same actions.
- **"Next time?" follows from the answer.** For a group whose policy is
  unset, and only for someone who may change the receipt settings, the
  answer just given is offered for next time in one card: "Always with a
  document" (policy always) or "Always without a document" (policy never)
  beside "Ask again" (policy ask). Not choosing changes nothing. The offer
  is gone since `tax-document/0039`, as an unset group no longer asks.
- **Back to terminal pinned under the thumb**, the payment detail a quiet
  link under it. Leaving without an answer leaves the payment undecided, as
  closing the sheet did.

## Alternatives considered

- **"Change to give" measured from the rounded charge**: it would no longer
  offer the rounding back, but still money recorded as kept.
- **The same three answers as a card in the page** (variant D): least
  change, but still two presses before a printout.
- **The steps in a panel docked at the bottom** (variant F): no scrim, but
  it still reads as a sheet and shrinks the amount on a low screen.
- **All three "next time" choices after every answer**: the answer already
  says which one the cashier means; "never" for a group that was just given
  a document stays in the receipt settings.

## Consequences

- `documentActionsOf` derives the actions and the switch from the
  question's answers, so the question model (`documentQuestionOf`) is
  unchanged; `answerHintKey`, the sheet's answer hints and the "decide
  later" card are gone.
- A press of Print or Receipt to phone before the document exists is held
  by the Paid screen until it is issued; a document issued on another
  device, or not issued, never runs it. A print still needs a press
  (tax-document/0011) and the digital receipt is still published only at a
  press (document-link/0008): `DocumentLinkButton` takes `publishNow` for
  the press made earlier.
- While a question shows, a document already issued for the payment (one
  whose EET alone is asked) shows no tiles of its own under it, so the
  screen has one row of Print and Receipt to phone.
- design/0012's countdown and split-bill alternatives stand as they were.

## Enforced by

- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > paidMoneyOf > shows cash rounded to whole crowns as paid, with nothing to hand back or tip`
- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > paidMoneyOf > splits a tip out of what was paid`
- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > documentActionsOf > leaves EET to the switch only when the question asks it`
- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > documentActionsOf > offers no Without document where the question has none`
- `apps/native-app/src/features/payment-wait/paid-document.test.ts > asks for the document in the page, never over it, through the document's own actions`
- `apps/native-app/src/features/payment-wait/paid-document.test.ts > publishes the digital receipt only at a press, on the Paid screen also one made before its document was issued`
