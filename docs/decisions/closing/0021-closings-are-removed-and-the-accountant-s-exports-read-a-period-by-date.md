# 0021 Closings are removed, and the accountant's exports read a period by date

Status: accepted
Date: 2026-12-19

## Context

A closing (closing/0001–0011) booked every money movement of the account
once, so a movement stayed "unclosed" until staff pressed a closing that
took it. Nothing closed by itself. Once the first press wrote the opening,
every payment, refund and claim stayed a candidate until the next press,
read whole and planned again on every change while the tab was open. A
business that stopped pressing piled them up for good, and the code said
so in its own notes. A closing also had none of what a close is in other
point-of-sale systems: no counted cash, no over or short, no printed
Z-report.

The owner found the feature poorly thought through and asked for it to go
(2026-12-19). The analysis behind it:

- **Other POS systems.** Toast, Square, Shopify POS, Lightspeed, Loyverse,
  SumUp, Zettle and Storyous build reports and exports from a date range
  or a business day. Where a close exists it is an optional count of the
  cash drawer, and nothing waits for it.
- **The law.** Czech law asks for no daily close: EET 1.0 and EET 2.0
  (zákon 180/2026 Sb.) report each sale.
- **What already relied on it.** The accountant's exports read a period by
  date already (closing/0014, closing/0015). They only borrowed the
  closing's movement code, called with no entries and nothing held back.

## Decision

- **Finito has no closings.** Gone are Accounting's Closings tab, a
  closing's detail, the press, the closing line on a payment's detail
  (narrowing navigation/0020), the closing column of Documents, and the
  owner's bitcoin switch (closing/0006). Accounting keeps Documents and
  Transactions (narrowing navigation/0023), and shows itself only for a
  business that issues documents, has an account transaction or has
  issued a document before.
- **The exports stand on their own.** `doklady.csv` and `prodeje.csv` and
  Documents' summary by day (closing/0012, closing/0014–0020) are in
  `modules/accounting-export`. The sales export builds each paid sale, the
  money a claim brought above it, and each refund from its own queries,
  with nothing held back.
- **Bitcoin stays its own way of payment.** Documents and exports name it
  "bitcoinem", as tax-document/0038 says. Bitcoin is not cash in law or in
  accounting, so nothing relabels it.
- **No migration.** The `closing`, `closingEntry` and `closingSettings`
  tables leave the schema, and so do the `closingId` hints on `payment`,
  `refund` and `reconciliationClaim` with their indexes. The device
  database's `closingDeviceState` goes too. Rows that devices already hold
  stay in their SQLite files, unread. Evolu quarantines a received change
  of a table or column the schema no longer has and still syncs it on
  (`validateColumnValue`), and it drops the indexes the schema no longer
  lists.

This supersedes closing/0001–0011.

## Alternatives considered

- **Close automatically at the end of a business day**, as Toast does. It
  keeps the bookkeeping the owner found useless, and still freezes
  movements a late sync changes afterwards.
- **A closing as a cash count only.** Counted cash against the expected
  cash of Statistics, per device and optional, would leave nothing to pile
  up. Nobody has asked for it yet.
- **Keeping the tables in the schema as dead columns.** Evolu needs no
  such thing to stay in sync.

## Consequences

- An account that pressed closings since v26.12.0 keeps those rows on its
  devices, and no screen shows them.
- The accountant gets the same exports as before: they never depended on
  a closing.
- Cash in the till is checked through Statistics' expected cash, as the
  help center already says (`guides/statistiky.ts`).

## Enforced by

- `apps/native-app/src/features/shared/activity-tab-order.test.ts > Activity for the day, Accounting for the month > draws Documents and Transactions in Accounting, opening on Documents`
- `apps/native-app/src/core/menu-routes.test.ts > Activity for the day, Accounting for the month > makes Accounting an owner's tab after Activity, its documents and transactions its roots`
- `apps/native-app/src/core/menu-routes.test.ts > Activity for the day, Accounting for the month > shows Accounting only to the owner of a business with something to account for`
- `apps/native-app/src/core/route-access.test.ts > native route access > keeps everything under Accounting owner-only: the documents and the transactions`
- `packages/core/src/modules/accounting-export/accounting-export-actions.test.ts > loadSalesExport > lists the paid sales by rate and their refunds below zero, a sale without a document too, and no unpaid payment`
- `packages/core/src/modules/accounting-export/accounting-export-utils.test.ts > refundMovement > books money above the goods its corrective document states outside the base, not as goods without a rate`
