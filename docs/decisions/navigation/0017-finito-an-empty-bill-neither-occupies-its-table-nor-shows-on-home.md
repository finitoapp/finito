# 0017 Finito: an empty bill neither occupies its table nor shows on home

Status: accepted
Date: 2026-12-06

## Context

A bill's row is written with its first line (`ensureBillExists`) and stays
open when everything on it is taken off again. Home showed such a bill as an occupied table with
"0 Kč" or as a chip in the no-table strip: noise on the screen staff read
all evening, a table that looks taken while nobody sits there, and a
second "New bill" press at that table started another empty bill beside it.
A bill a waiter names for a guest before ordering (a bar tab) is a
different case: it stands for someone.

## Decision

Finito alone.

- **A bill with nothing on it (no item, its net item count zero), no name
  and no payment is empty** (`isEmptyBill`). Home leaves it out: it does
  not make its table occupied, is not counted, summed or listed on no
  table.
- **A free table with an empty bill says so** ("empty bill") and **a press
  on it opens that bill again** rather than starting another; so does New
  bill at the table from its sheet or panel.
- **A named bill counts**, empty or not, and so does one with any payment.
- **The bill's table picker agrees**: a table holding only an empty bill
  is free there too.
- Home's New bill, a bill on no table, mints a bill once per visit as
  before (navigation/0016) and opens no earlier empty bill.

## Alternatives considered

- **Discarding empty bills by themselves**: a bill one device just opened
  would vanish under another device's waiter before the first item lands.
- **Counting every open bill**, as before: see Context.
- **Hiding an empty bill on no table without a way back**: the bill stays
  open and reachable from Activity › Bills; home only stops showing it.

## Consequences

- An empty bill on no table is reached only from Activity's bills or by its
  link; nothing closes it.
- Seating a booking still opens its table's first open bill, empty or not
  (reservation/0005).
- Payky's pos overview still counts every open bill.
- **Deleting a table that holds only an empty bill is still refused**
  ("has open bills", `deleteTable`), though home calls the table free: the
  action is Payky's too, where every open bill counts, and deleting the
  table would leave an open bill on a deleted one. Staff discard the empty
  bill from Activity › Bills first.

## Enforced by

- `apps/native-app/src/features/terminal-home/table-display.test.ts > the empty bill (navigation/0017) > is one with nothing on it, no name and no payment`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > the empty bill (navigation/0017) > leaves its table free, and a press on it opens that bill again`
- `apps/native-app/src/features/terminal-home/table-display.test.ts > the empty bill (navigation/0017) > is left out of an occupied table's count, amount and press`

`PosOverviewPage` leaves empty bills out of the no-table list and the
summary, and the bill's table picker (`assign-table-dialog.tsx`) out of a
table's occupancy, through `isEmptyBill`, which review keeps so.
