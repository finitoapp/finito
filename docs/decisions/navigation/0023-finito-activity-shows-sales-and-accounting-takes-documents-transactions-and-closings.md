# 0023 Finito: Activity shows sales, and Accounting takes documents, transactions and closings

Status: accepted
Date: 2026-12-17

## Context

After navigation/0020 and navigation/0021, Activity had six tabs:
Payments, Documents, Bills, Transactions, Closings and Statistics. The
product manager found it far too complicated (2026-12-17). One sale showed
up almost alike in three tables (its bill, its payment, its document), and
the tabs mixed two audiences: staff checking today, sale by sale, and the
owner and the accountant closing a month. On a phone the tabs scrolled
sideways.

The owner reviewed mockups ("Prodeje + Účetnictví", 2026-12-17) that split
the section by who looks and asked for them to be built.

## Decision

- **Activity** keeps the day: **Sales** (its index, `/activity`) and
  **Statistics**. Payments and Bills are no longer tabs.
- **A sale is a bill with its payments, or a payment with no bill** (one
  from the keypad, titled "From the keypad"). Sales lists one row per
  sale, newest first, in navigation/0021's day cards. A bill's time is
  when it was opened; a bill-less payment's, when it was made. Empty
  bills are left out (navigation/0017).
  - A bill's payments are counted by those that took money or still wait
    for it; a canceled or expired attempt that took none does not split
    it. A bill paid once shows that payment's method, and its date and
    time beside it when it was paid on another day than the bill was
    opened. A bill paid by two or more payments shows how many on its row
    and, on a wide window, each payment as an indented row under it,
    oldest first, with its own attention, its failed attempts among them.
    A phone sums the counted ones on the bill's row ("Cash 600 Kč · Card
    580 Kč"). A failed attempt shows under a bill only when the bill is
    split or the attempt is its only payment; otherwise it is left to the
    bill's detail. A payment row dated another day than its card shows its
    date beside its time.
  - A day's card holds the sales opened that day, but its totals (the
    paid count, the takings by method and the total) count the payments
    made that day, wherever their sale's row stands, as Statistics and the
    closings do: a tab opened at 23:50 and paid at 00:10 is listed under
    the first day and counted in the second. The list reads every payment
    made since its oldest listed day for this, and those of them whose
    sales are not on the page. A day whose payments are not all read yet
    shows no totals, as one that may continue on the next page does
    (navigation/0021); a day on which money came only for older sales has
    no card, so its takings show only in Statistics.
  - Needs attention is the bill's and its payments' together, each thing
    once: the longest wait for money, the bill's coverage from the bill
    alone, a refund per payment, and nothing from an attempt that took no
    money (its own row says how it ended).
  - A bill's row opens the bill's detail beside the list, a payment's row
    the payment's.
  - Filters: Missing document, Missing money (navigation/0021's 40 days),
    With a refund, Open and Discarded, which also looks back 40 days, to
    the bills discarded since, and says so under the filters while it is
    chosen. A payment's filter keeps the sales
    with one of its payments; `?filter=undecided` still opens Missing
    document (tax-document/0027). The filters are always all drawn and
    count nothing: Open and Discarded read their bills only while chosen,
    and an empty one shows an empty list.
- **Accounting** ("Účetnictví") is a menu entry after Activity with
  **Documents** (its index, `/accounting`), **Transactions** and
  **Closings**, and their details under `/accounting/...`. Documents keep
  navigation/0020's month, VAT, number series and the accountant's
  export; their count of payments waiting for a document opens Sales
  filtered to them. The entry carries no dot: unpaired money is found
  under Transactions' Unpaired filter. The tabs count nothing, nor do Transactions' accounts and
  filters: navigation/0020's unpaired count on each account and on
  Unpaired is gone, and the accounts are read without it.
- Accounting needs `admin`, every screen of it the closing press
  included. A device without `admin` does not see the entry and reads
  none of its queries. Nor does a business with nothing to account for:
  no documents switched on, no document issued, no account transaction
  and no closing, each asked of one row. On a payment's detail a device
  without `admin` sees the cards of its money, documents and closing, and
  the movement on its method's row, without their links, rather than being
  sent to the PIN.

This narrows navigation/0020 (where documents, transactions and closings
live, and documents' `activity` permission) and navigation/0021 (Payments'
and Bills' tables become Sales'), and closing/0008's shift lead, who no
longer presses a closing. The rest of them stands.

Narrowed by settings/0014: Activity's days end at the hour the account
chooses, midnight by default.

## Alternatives considered

- **One merged timeline of bills, payments and documents** (navigation/0020
  already rejected it): long and mixed for a day, and the accountant asks
  for one kind at a time.
- **Each payment its own row, the bill only a label**: a split bill would
  read as two sales, and open or discarded bills would have no row.
- **Keeping documents under Activity for staff**: staff only print a
  receipt, which the payment's detail does.

## Consequences

- A shift lead without `admin` cannot press a closing any more
  (closing/0008 let them). Giving the press back means `confirm` on
  `/accounting/closings/new` and showing them the entry.
- An empty bill on no table, which navigation/0017 left reachable from
  Activity › Bills, is now reachable from nowhere; it holds nothing.
- A business's first closing is reached only once it has documents,
  transactions or a closing; any business taking cash has transactions.
- `payment`'s index on `billId` became one on `(billId, createdAt)`, so a
  bill-less payment's page is a seek, as a bill's is.
- The menu is always mounted, so what it reads runs on every write: the
  entry's signals are one-row reads, and it has no dot, which would be a
  search of the unpaired money on every write. Nothing in the menu tells
  the owner that money waits to be paired.
- A bill discarded more than 40 days ago is reachable from Sales only by
  scrolling to its day.
- On a wide window the list beside a detail is a second mount of Sales
  (navigation/0002's master pane), so opening a row's detail starts that
  list at its top. Payments and Bills did the same before this decision.
- Payky's web app is unchanged.

## Enforced by

- `apps/native-app/src/features/shared/activity-tab-order.test.ts > Activity for the day, Accounting for the month > draws Sales and Statistics in Activity, opening on Sales`
- `apps/native-app/src/features/shared/activity-tab-order.test.ts > Activity for the day, Accounting for the month > draws Documents and Transactions in Accounting, opening on Documents`
- `apps/native-app/src/core/menu-routes.test.ts > Activity for the day, Accounting for the month > keeps Sales and Statistics in Activity, a bill's detail beside Sales`
- `apps/native-app/src/core/menu-routes.test.ts > Activity for the day, Accounting for the month > makes Accounting an owner's tab after Activity, its documents and transactions its roots`
- `apps/native-app/src/core/menu-routes.test.ts > Activity for the day, Accounting for the month > shows Accounting only to the owner of a business with something to account for`
- `apps/native-app/src/core/route-access.test.ts > native route access > keeps everything under Accounting owner-only: the documents and the transactions`
- `packages/core/src/modules/bill/sale-list-queries.test.ts > Finito's sales list > pages bills and payments without a bill as one list, newest first, empty bills left out`
- `packages/core/src/modules/bill/sale-list-queries.test.ts > Finito's sales list > keeps the sales with one of a filter's payments, or only its bills`
- `packages/core/src/modules/bill/sale-list-queries.test.ts > Finito's sales list > walks each half's index newest first, so a page costs its length, not the history's`
- `packages/core/src/modules/bill/sale-list-queries.test.ts > Finito's sales list > finds the open bills and those discarded in the last 40 days that are not empty`
- `apps/native-app/src/features/activity/sales.test.ts > a sale is a bill with its payments, or a payment with no bill > keeps the page's order and puts a bill's payments under it, oldest first`
- `apps/native-app/src/features/activity/sales.test.ts > a sale's row says what its bill and its payments need > says each thing once, the longest wait for money, and each refund apart`
- `apps/native-app/src/features/activity/sales.test.ts > a sale's row says what its bill and its payments need > leaves the bill's coverage to the bill and an attempt that took no money unsaid`
- `apps/native-app/src/features/activity/sales.test.ts > the sales list's filters > opens the notification's undecided documents as Missing document, and an unknown filter as all`
- `apps/native-app/src/features/activity/sales.test.ts > a bill's row splits by the payments that took money > is not split by a failed attempt, which it leaves to the bill's detail`
- `apps/native-app/src/features/activity/sales.test.ts > a bill's row splits by the payments that took money > draws a split bill's failed attempts among its payments, and a bill's only attempt`
- `apps/native-app/src/features/activity/sales.test.ts > a day's totals count the payments made that day > counts a tab paid after midnight on the day it was paid, not the day it was opened`
- `apps/native-app/src/features/activity/sales.test.ts > a day's totals count the payments made that day > says nothing of a day before the payments read or with a payment not loaded yet`
