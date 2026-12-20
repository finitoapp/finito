# 0012 Finito's Paid screen leads with its amount and the change

Status: superseded by design/0018
Date: 2026-12-18

## Context

After a payment, Finito showed a plain check, "Paid" and two buttons
centered on the screen, with the document's question and buttons under
them. The cashier's next steps were not on it: how much change to hand
back for cash, how much of the amount was a tip, which method paid. The
payment detail held all of that, a press away from checkout. "Back to
terminal", the press that ends every checkout, moved down whenever the
document block grew.

## Decision

- **The check, the amount and how it came first.** A success check pops in
  on a soft halo (skipped under reduced motion, with a confirming haptic),
  then "Paid", the amount as the screen's figure, the methods as chips and
  the table and time on one line.
- **What the cashier does next with the money.** Cash over the amount shows
  "Change to give" as its own tinted card with the change large and the
  cash received under it; a tip shows the purchase and the tip as two rows.
  Neither shows when there is nothing to hand back or no tip.
- **Then the document** (document-link/0008, tax-document/0027): its
  question in a sheet whose answers each say what they do, the full answer
  set off on the accent's tint; a card to reopen it when closed; a notice
  card when the document waits, belongs to another device or the payment
  brought less.
- **Back to terminal pinned under the thumb.** It sits at the bottom of the
  screen, out of the scroll, with the payment detail a quiet link under it.

## Alternatives considered

- **A countdown back to the terminal**: not now; a cashier reading the
  change or answering the question would lose the screen.
- **Paying the rest of a split bill from here**: not now; it needs its own
  flow.

## Consequences

- The Paid screen is its own file, `features/payment-wait/paid-screen.tsx`,
  and no longer uses `SuccessPanel`; web's Paid panel stays as it was.
- `paidMoneyOf` decides when the change and the tip show.

## Enforced by

- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > paidMoneyOf > shows the change only when more cash came than the amount`
- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > paidMoneyOf > splits a tip out of the amount`
- `apps/native-app/src/features/payment-wait/paid-summary.test.ts > answerHintKey > says what each answer does`
