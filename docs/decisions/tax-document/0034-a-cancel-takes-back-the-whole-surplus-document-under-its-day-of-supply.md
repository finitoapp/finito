# 0034 A cancel takes back the whole surplus document, under its day of supply

Status: accepted
Date: 2026-12-19

## Context

A surplus document is cancelled by a corrective document that negates its
lines, its recap and its goods (`tax-document/0018`). The surplus document
also states its rounding, its tip and the money above its goods, and says
what was paid in all (`tax-document/0007`). The cancel left them standing:
in the accountant's export a document of 1 050,40 Kč (goods 1 000, tip 50,
rounding 0,40), its duplicate and the cancel added up to 1 100,80 Kč, while
1 050,40 Kč arrived. The VAT was right, since the recap was negated whole.

A duplicate is no second supply: its tax is owed only because a document
states it (ZDPH § 108 odst. 4 písm. g)), and it is corrected by a corrective
document under § 43 odst. 2 písm. a), in the period of the duplicate
(§ 43 odst. 1), at its rate (§ 43 odst. 3). A correction that leaves the
takings overstated makes the records incorrect (ZoÚ § 35 odst. 1). The
rounding is outside the tax base (§ 36 odst. 5), and so is a voluntary tip,
which is no consideration for the supply (our reading, after CJEU C-16/93
Tolsma). A review from a Czech accountant's point of view agreed, and the
user decided on 2026-12-19 for the variant below.

## Decision

- **A cancel takes back the whole surplus document**
  (`draftDuplicateCancel`): its lines, recap and goods as before, and in
  `cancelledDocument` its rounding, tip and money above the goods,
  negated, with the document's day of supply (its `suppliedOn`, else its
  day of issue).
- **The cancel prints them as the sale does**: "Rozdíl celkem" for the
  goods, then each of Zaokrouhlení, Spropitné and Přeplatek that is not
  zero, then "Storno celkem" for the whole, when that differs from the
  goods. "DUZP dokladu" with the cancelled document's day of supply follows
  "K dokladu".
- **Every cancel says "Vráceno: nic"**, an earlier one too, so nobody books
  it as money paid out of the till.
- **The export reads the cancel**: in both details its `Den plnění` is the
  cancelled document's day of supply, where its tax belongs, and its
  Spropitné, Zaokrouhlení, Přeplatek and total are the negated ones, so a
  document, its duplicate and the cancel add up to the money that arrived.
  `Vystaveno dne` stays the day of the cancel.
- **A refund's correction is unchanged**: it corrects goods only, under
  its day of correcting (§ 42).
- **Cancels issued before stay as they are.** Nothing rewrites them; their
  tip and rounding the accountant takes back by an internal document.

## Alternatives considered

- **Only the export subtracting the duplicate's tip and rounding**, read
  from the duplicate: the export would show amounts no document states,
  and the printed cancel would still not undo the whole duplicate.
- **The day of the cancel as its day of supply**: a cancel in the next
  month would land its tax in the wrong period.
- **Listing earlier cancels that left a tip or rounding**: few exist while
  tax documents are experimental; added when one is asked for.

## Consequences

- An export of the month of the cancel can hold a row dated in an earlier
  month, as `closing/0018`'s taking back does.
- `total` of a corrective document stays its goods, which every reading of
  holdings and refunds relies on; the whole of a cancel is
  `total` plus `cancelledDocument`.
- A refund that returns money above the goods still documents only goods;
  that is a question of its own.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: cancelling a surplus document > cancelling one of two documents issues a corrective document for the whole of it, with Duplicitní doklad and the day of the cancel, and neither issued row changes`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a cancelled duplicate takes back its rounding, tip and money above the goods and names its day of supply, with the whole of it below`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a cancelled duplicate says Duplicitní doklad and that no money went back`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a cancelled duplicate prints Důvod: Duplicitní doklad, the duplicate's day of supply, what it takes back beyond the goods and that no money went back`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv over a cancelled duplicate (tax-document/0034) > takes back the duplicate's tip and rounding too, under the duplicate's day of supply`
- `packages/core/src/modules/accounting-export/accounting-export-csv.test.ts > formatDocumentsCsv over a cancelled duplicate (tax-document/0034) > counts the money of one payment once in the summary of its document, its duplicate and the cancel`
