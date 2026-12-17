# 0020 Finito: Activity shows documents and account transactions, linked through the payment

Status: accepted
Date: 2026-12-16

## Context

One sale leaves four records that read almost alike: the bill (what was
ordered), the payment (what was asked for), the account transaction (the
money that really moved on an account) and the tax document (what was
issued for the payment). Activity listed only payments and bills. A
document could be found only on its payment's detail, and an account's
movements only deep in Settings, under that payment account. An owner
tracing a sale to the bank, or a document to the money, had to know where
each one lived. Unpaired incoming money (a transfer nothing matched) had
no place where it showed up at all.

Point-of-sale and payment software (Stripe, Square, Shopify, Toast,
Dotykačka, Storyous) keeps a business view (orders, documents) and a money
view (payouts, movements) apart, and shows the links between them on each
record's detail. The owner reviewed mockups of that model in Finito's
look, on a phone and on a wide window, and asked for it to be built.

## Decision

- The payment is the record that links the others. At the top of its
  detail, **Links** shows its bill as a card, and under it, indented as
  what the bill was paid by, a card each for the money paid for it (and
  whether a job or staff paired it), its documents, its refunds and the
  closing that took it, or why none has yet (closing/0008; the closing's
  own section further down the detail is gone). Each card has an icon on
  a tinted tile over a muted line, and opens what it names; what is still
  missing is a dashed amber box: money for a waiting payment, a document
  still owed, or a closing a paid payment still waits for. The detail
  looks the same on a phone and beside the list on a wide window, its
  head centered as design/0009 has it: the panel is the phone's screen,
  not a layout of its own.
- The payment detail's pinned footer holds **Print receipt** (a printer
  icon) beside design/0009's Refund, once the payment has a document in
  force, so printing it needs no scroll to the document: on the receipt
  printer when one is set up, otherwise printed or saved as a PDF from the
  browser, or shared as a PDF on a phone. The document's block keeps the
  other way and drops the one the footer does.
- Activity has two more tabs: **Documents**, the accountant's view of
  the sales, right after Payments, and **Transactions**, after Bills.
  Payments stay first and the tab Activity opens on: the payment is the
  record that links the others, staff look payments up all day, and a
  business that issues no documents would open on an empty screen. The tabs are text tabs over a rule, the open one
  underlined in the gold (the kit's `line` tabs), and scroll sideways when
  they do not fit. Transactions shows how much incoming money is unpaired
  in an amber badge beside its name.
- **Payments** shows each payment's links as small pills: its document
  ("document", "tax document"), its money, a refund and its closing. A
  pill is green once the thing exists, amber while it is missing ("missing
  document", "missing money"), and dashed while it cannot exist yet. The
  filters are Missing document, Missing money and With a refund, each with
  its count, the first two in amber; the notification's
  `?filter=undecided` opens Missing document.
  Narrowed by navigation/0021: the pills on Payments' rows are gone, a row
  shows only what needs attention, and the links stay on the detail.
- **Documents** shows one month at a time (`?month=yyyy-MM`) and can be
  narrowed to corrective documents. Above the list are the month's VAT
  base and tax per rate, what it took outside the rates (tips, rounding),
  and each number series' first and last number, with any gap counted. A
  correction is listed indented under the document it corrects. A
  document's own screen (`/activity/documents/[documentId]`) shows it as
  the mockups draw it: its kind over its number, what it is tied to as
  pills under them (its payment, the refund it corrects, the document it
  corrects or replaces and those correcting or replacing it, a correction
  in red), the paper as the printer prints it on a tinted ground, and the
  reprint and the PDF share side by side in its footer.
  Payments still waiting for a document are counted in a button that
  opens them in Payments.
- **Transactions** lists every account's movements or one account's, each
  account with its unpaired count: on a window wide enough for a table and
  a rail, in a rail beside the table ("Where money comes in"), otherwise
  as chips above the list. It filters to Unpaired, Incoming or
  Outgoing. Each row says what the movement is paired with: a payment
  ("auto" or "by hand"), a withdrawal, a transfer, or no sale
  (account/0014). A movement opens its screen
  (`/activity/transactions/[transactionId]`). The old screens under
  Settings → Payment methods → an account are gone, and an account's row
  opens Activity's Transactions filtered to it.
- Incoming fiat money that no payment claims is paired by hand on its
  detail ("Which payment is it?"). The candidates are open payments in its
  currency from the 30 days before it up to the day after, nearest its
  amount first. Each says "same amount" or the difference. A button pairs
  with the first one at once when its amount is the same. Pairing writes a manual
  reconciliation claim, as the payment detail's own pairing does.
- For a Czech business, **Export for the accountant** (closing/0007) sits
  at the end of Documents' toolbar, after the month and the filters,
  behind `admin`, and opens on the month shown (up to today while it
  runs): the accountant's export lives with the accountant's documents. It
  is neither in Activity's header nor beside the press on Closings (narrowing closing/0008's export).
- On a wide window the three lists are **tables**. Payments: number,
  time, bill, method, amount, status, links. Documents: number, time,
  kind, base, VAT, total, payment, closing. Transactions: time,
  counterparty and message, VS/SS, amount, pairing. Each table is one
  card: its columns named once at the top in small capitals, each day a
  shaded band with its heading, each row without a chevron and the
  number set semibold; the row whose detail is open beside it takes the
  gold stripe. Narrowed by navigation/0021: each day is a card of its own
  under a tab naming it, its columns named at its top, and Payments'
  columns are time, bill, method, amount and needs attention.
  Filter chips are the kit's 28 high. The detail beside a
  table is a panel, a card of its own the screen draws on, its footer's
  buttons under a rule; the bill heading a payment's links sits on the
  neutral fill, with its status and total. The detail opens beside the list in a fixed panel
  (`detailPaneWidths`: 460, 440, 420 px for payments and bills, documents
  and transactions, and 460 for a closing beside Closings). Closings and
  Statistics take the wide window's whole width too, as the tables do:
  Statistics draw their five figures in one row, then the chart, the
  heatmap and the best sellers on the left and the money's breakdowns in a
  column beside them. The menu draws Activity as lucide's `activity` pulse. Below 640 px of list, the rows are the phone's
  two-line rows, with the pills under the details.
- Documents need the `activity` permission, as payments and bills do.
  Transactions stay owner-only (`admin`), as they were under Settings.

## Alternatives considered

- **One merged timeline** of all four records reads short for one sale,
  but long and mixed for a day, and an accountant asks for one kind at a
  time.
- **Keeping transactions in Settings** leaves the money view where staff
  setting up a payment method look, not where an owner checking the day
  does.
- **A "today" chip and a method filter on Payments** were in the mockups.
  The list is already grouped by day, each day with its total, so they
  were left out.

## Consequences

- Activity's tab row holds six tabs and scrolls on a phone. It scrolls to
  the end when Closings or Statistics is open.
- Documents shows a month at once, not page by page. A month of a busy
  café is a few thousand rows.
- Payky's web app is unchanged.

## Enforced by

- `apps/native-app/src/features/shared/activity-tab-order.test.ts > Activity opens on Payments, Documents beside them (navigation/0020) > draws Payments first, Documents second, and opens Activity on Payments`
- `apps/native-app/src/features/activity/closing-view.test.ts > the export from Documents (navigation/0020) > covers the month on screen, up to today while it runs`

- `apps/native-app/src/core/menu-routes.test.ts > Activity's documents and transactions (navigation/0020) > makes both Activity tabs whose detail opens beside their list`
- `apps/native-app/src/core/route-access.test.ts > native route access > opens the documents with activity and keeps the account transactions owner-only (navigation/0020)`
- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.test.ts > manual pairing > lists unpaired money and its candidate payments until it is paired`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > issuedDocumentOf > reads a sale under its sale's code and a correction under its refund's reversal`
- `packages/core/src/modules/reconciliation-claim/reconciliation-claim-actions.test.ts > manual pairing > takes money marked as no sale off the unpaired money until the mark is taken back (account/0014)`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > summarizeDocumentsVat > sums each rate over the sales and their corrections, highest rate first, and the tips and rounding outside them`
- `apps/native-app/src/core/master-pane.test.ts > Activity's tables beside a fixed-width detail (navigation/0020) > keeps the detail of each Activity list a fixed panel and halves the rest`
