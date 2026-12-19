# 0022 Accounting's month figures are the sum of the export's summary

Status: accepted
Date: 2026-12-19

## Context

Above accounting's Documents stood the month's VAT base and tax per rate,
what it took outside the rates (tips and rounding together) and the number
series (navigation/0020). The VAT was summed apart from the export, over
the documents issued in the month, by the day of issue: an invoice asked
for the day after its payment, or a taking back of an earlier month's
receipt, put it in another month than `doklady-souhrn-….csv` does
(closing/0017, closing/0018), and a receipt a tax document replaced was
counted at its rates a second time. The owner saw one VAT on the screen
and the accountant got another.

The user asked on 2026-12-19 whether a summary of the whole month is
worth having, and decided for figures above the list rather than a view
of their own.

## Decision

- **The month's figures are the sum of the export's summary**
  (`summarizeMonth`): of the days `summarizeByDay` gives for the month
  (closing/0020), so of the rows `doklady-souhrn-….csv` writes for it. No
  second sum of the documents.
- **The days of supply in the month** are summed, the invoices'
  rows too: a card per rate with its base and its tax, `Osvobozeno` and
  `Bez DPH` when the month holds them, **Total for the month** with its
  money by way of payment, then **Tip**, **Rounding** and **Overpayment**
  each on a card of its own when it is not zero. A rate with nothing at it
  has no card.
- **A day of supply before the month** (a taking back or a cancel of an
  earlier supply) is not in them: it is one card, **From earlier months**,
  its total and its VAT by rate, as the summary lists those days under a
  heading of their own.
- **One currency at a time**: each currency the month holds has its own
  cards, never summed.
- **The number series card stays** as navigation/0020 has it.
- The figures stand above all three views of Documents.

## Alternatives considered

- **A view of the whole month beside the summary by day**: the figures
  are a handful of numbers, and the days stay where the cash book and the
  card payouts are checked (closing/0017).
- **Keeping the sum by day of issue**: the month's VAT would differ from
  the export's, as it did.
- **Tips and rounding on one card**: the accountant books them apart; a
  tip passed to the staff is no takings.
- **Folding the earlier days into the month**: the figures would not be
  the month's days of supply the accountant books in the period.

## Consequences

- Documents always reads the export's queries for the month, not only in
  the summary view.
- A change to the export's summary changes the figures with it.

## Enforced by

- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > summarizeByDay (closing/0020) > sums the month to the export's summary of its days of supply, each currency apart, the days before it apart (closing/0022)`
