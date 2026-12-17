# 0021 Finito: Activity shows each day as a tabbed card and a row only what needs attention

Status: accepted
Date: 2026-12-17

## Context

navigation/0020 made Payments a table on a wide window: one card for
every day, each day an 11 px grey band inside it, the payment's number
bold in the first column, a status column and a link pill per document,
money, refund and closing. In use, every ordinary row repeated "● Paid"
and a green "money" pill, so the few payments that needed something
drowned among them. The table stretched over the whole window, the
method's long label was cut short, a day had no summary, and on a phone a
row showed a green check, "Paid" and "money", three confirmations of one
fact, 77 px tall.

The owner reviewed two directions in mockups (2026-12-17) and chose A,
"the day as a tab".

## Decision

- **Each day is its own card under a tab.** Above the card's top left a
  tab names the day ("Today", "Yesterday", else its weekday) with the
  date beside it in the muted ink, on the card's fill and rimmed by its
  edge, reaching over the card's top edge so the two read as one shape.
  Right of the tab, on the page, the day's summary: "8 paid · 2 076 Kč"
  on a wide window, the total alone on a phone, left off while the day
  may continue on the next page or a filter shows only some of it. The tab stays at the top while its day
  scrolls under it. Every Activity list draws its days so; a table
  repeats its column names at the top of each card.
- **A Payments row says only what needs attention.** On a wide window the
  columns are time, bill (its label or number, with its table muted
  after it), method (its icon and a short name: Cash, Card, Terminal,
  Transfer, Lightning, …), amount (a tip on a muted line under it, a
  void amount struck through) and needs attention. The payment's number
  is not in the list: it only serves pairing money, which Transactions
  and the payment's detail show. Needs attention holds amber
  pills for what staff must act on (money still awaited and for how
  long, in minutes, hours or days, kept up to the minute, a missing document, another document mark, a collision or the
  bill's coverage being off), a neutral pill for a refund, and how an
  expired or canceled payment ended in muted text. A paid payment with
  its money and its document shows nothing there. A row with an amber
  pill keeps the amber stripe. The status column and the green link
  pills are gone; the links stay on the payment's detail. The day's card
  ends with its totals: the paid count, under the method column what
  came in by each method that settled it (a payment settled by several
  split by its transactions, a day that took two currencies listing each
  apart), the total, and how many rows wait to be resolved; a filtered
  list draws no totals. A row's screen-reader label names its time, bill,
  amount and pills.
- **On a phone** a payment's row is the time on the left, the bill (and
  its table) over the method's icon and short name (and the tip), the
  pills only when there are any, and the amount right. No status icon.
- **Bills take the same day table.** On a wide window the columns are
  time, bill (its label or number, its table muted after it), paid by
  (the icon and short name of each method that settled it, "—" while
  nothing did), amount (the tips on a muted line under it, a canceled
  bill's total struck through) and needs attention. Needs attention holds
  only the exceptions: a neutral "Open" pill for a bill still open (its
  normal state, but staff want to see it), amber pills for a canceled
  bill its payments cover, an overpaid one, and an underpaid one once a
  payment landed or it was closed without one, and "Canceled" in muted
  text. A closed bill its payments cover shows nothing there; the status
  icon and "Closed" are gone. On a phone a bill's row is laid out as a
  payment's, its items' count under it while nothing paid it. The day's
  summary ("3 closed") and closing totals count its closed bills.
- **Transactions lose the symbols column.** A movement is titled by its
  bank note, or else its account, with a muted line under it for the
  account (when every account is listed) and its variable and specific
  symbols, only those it has. The row does not repeat the direction: the
  signed, colored amount shows it. Incoming money no payment claims is
  the only amber pill ("Unpaired"), giving the row its stripe; every
  other pairing (a payment with its number, "auto" or "by hand", a
  refund, no sale, a withdrawal, a transfer) is muted text, and outgoing
  money nothing explains shows nothing; a phone's row shows them under
  its title and colors incoming money green, as the table does. A
  payment's number leaves out its date when it is the movement's own day,
  which the tab names. A day's tab shows its movements and what came in.
- **Missing money looks back 40 days.** The Missing money filter lists
  only payments of the last 40 days still waiting for their money, and
  says so under the filters while it is chosen. Nothing on a
  payment says it was paid (its claims do), so finding the unpaid ones
  checks each payment; without the window that walked every payment ever
  taken on every write while Activity was open (137 ms at 100 000 cash
  and card payments on a desktop; 23 ms with the window at 200 payments a
  day, whatever the history's length). A payment still unpaid after
  40 days is no longer a task: its row still says how long it waits, in
  muted text without the stripe, and its detail and Transactions'
  unpaired money hold the rest.

This narrows navigation/0020: its link pills on Payments' rows and its
one card with day bands are replaced as above; its filters, Documents' table,
its detail panel and the rest stand.

## Alternatives considered

- **B, past days collapsed into day summaries by week**: today open, each
  earlier day one line with its total and counts, opened on a press. It
  reads shortest, but hides the rows staff search by time, and an
  exception on a past day hides behind a press. The owner chose A.
- **Keeping the status column with only the exceptions colored**: still
  a word per row that says nothing on most of them.
- **A column beside Payments' table summing up today** (takings, a bar
  by method, what needs attention): built, then dropped the same day. It
  repeated the day's tab and totals and the filter chips, and took width
  from the table; its breakdown by method moved into the totals row.

## Consequences

- Czech copy avoids counted nouns ("37× zaplaceno", "Plateb: 37"): the
  translations carry no plural forms.
- Payky's web app is unchanged.

## Enforced by

- `apps/native-app/src/features/activity/payment-attention.test.ts > a payment's row says only what needs attention (navigation/0021) > says nothing of a paid payment with its money and its document`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a payment's row says only what needs attention (navigation/0021) > asks for the money, the document and the bill's coverage, and only states a refund`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a payment's row says only what needs attention (navigation/0021) > names how an ended payment ended and asks nothing of it`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a payment's row says only what needs attention (navigation/0021) > keeps a canceled payment whose money came anyway a task`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a payment's row says only what needs attention (navigation/0021) > leaves money awaited past the filter's 40 days out of the tasks`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a day's totals row splits its takings by method (navigation/0021) > sums the paid payments by the methods that settled them`
- `apps/native-app/src/features/activity/payment-attention.test.ts > a day's totals row splits its takings by method (navigation/0021) > keeps each currency apart, the newest payment's first`
- `packages/app-shared/src/activity-history.test.ts > formatActivityDayTotal > is the day's total once the group is complete, none before`
- `packages/app-shared/src/format-elapsed.test.ts > formatElapsed > shows minutes under an hour, then hours and leftover minutes, then days and hours`
- `apps/native-app/src/features/activity/bill-attention.test.ts > a bill's row says only what needs attention (navigation/0021) > says nothing of a closed bill its payments cover`
- `apps/native-app/src/features/activity/bill-attention.test.ts > a bill's row says only what needs attention (navigation/0021) > shows an open bill without asking to act, until a payment leaves it short`
- `apps/native-app/src/features/activity/bill-attention.test.ts > a bill's row says only what needs attention (navigation/0021) > asks about a collision and overpayment, and only names a plain cancellation`
- `packages/app-shared/src/activity-history.test.ts > activityDayHeading (navigation/0021) > names today and yesterday, with the weekday and date beside them`
- `apps/native-app/src/features/activity/transaction-row.test.ts > pairingOf > incoming money no payment claims asks to be paired`
- `apps/native-app/src/features/activity/transaction-row.test.ts > pairingOf > money marked as no sale is muted text`
- `apps/native-app/src/features/activity/transaction-row.test.ts > pairingOf > a payment numbered on the movement's day reads without the date`
- `apps/native-app/src/features/activity/transaction-row.test.ts > transactionLines > the note titles it; the account and the symbols it has go under it`
- `packages/core/src/modules/payment/payment-links-queries.test.ts > money still missing is looked for in the last 40 days only, by a seek of the window`
