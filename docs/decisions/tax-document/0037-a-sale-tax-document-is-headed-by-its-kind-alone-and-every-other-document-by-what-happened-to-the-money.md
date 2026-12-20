# 0037 A sale tax document is headed by its kind alone, and every other document by what happened to the money

Status: accepted
Date: 2026-12-20

## Context

tax-document/0023 headed every document by what happened to the money and
named its kind on a second row, so a guest who got money back read "Doklad
o vrácení platby" first instead of "Opravný daňový doklad". On a sale the
first row says nothing the paper does not: every receipt is of a payment.
A VAT payer's everyday receipt so took two strong rows, "Doklad o
zaplacení" over "Zjednodušený daňový doklad", one more row of paper on
nearly every receipt, and guests know "Zjednodušený daňový doklad" from
every till. The law sets no title (§ 26 odst. 1, § 29, § 30a and § 45 ZDPH
list údaje, none of them a title), and a non-payer's document must not call
itself a tax document (§ 108 odst. 4 písm. g)); the EET act of 2027
(zákon č. 180/2026 Sb.) sets no receipt at all. The product owner decided
on 2026-12-20 to save the row.

## Decision

- A document's heading is one or two strong rows, drawn by `documentText`
  from its frozen content at every way out.
- A VAT payer's sale tax document is headed by its kind alone:
  "Zjednodušený daňový doklad" (`simplifiedTaxDocument`) or "Daňový doklad"
  (`fullTaxDocument`), with no second row.
- Every other document's first row says what happened to the money:
  "Doklad o zaplacení" on a non-payer's receipt and on a VAT payer's receipt
  without a buyer, "Doklad o vrácení platby" on the corrective document of
  a refund, "Storno dokladu" on the corrective document of a duplicate
  cancel.
- The second row, `taxStatus`, names a corrective document's kind,
  "Opravný daňový doklad". A VAT payer's receipt without a buyer
  (`tax-document/0016`) and its refund or cancel say "Není daňovým
  dokladem" there, read from the seller's DIČ, as the seller's rows are. A
  non-payer's receipt and its refund have no second row.
- A duplicate cancel of a document without VAT reads "Den storna" and
  "Rozdíl celkem". A corrective tax document keeps "Den opravy" and
  "Rozdíl celkem" for both reasons, the words of § 45.
- Finito's list of documents shows a document's heading among its details
  and only its second row as its status, so no row says the kind twice.

## Alternatives considered

- **Keeping both rows on a sale** (tax-document/0023): a row of paper on
  nearly every receipt for words that say nothing new.
- **Both on one row**, "Doklad o zaplacení – zjednodušený daňový doklad":
  longer than the 32 columns, so it wraps back onto two.
- **The kind alone on a corrective document too**: the guest who gets money
  back would read "Opravný daňový doklad" first again, which tax-document/0023
  set out to end.
- **"Doklad o zaplacení" alone on a VAT payer's receipt without a buyer**:
  it carries the seller's DIČ, so without "Není daňovým dokladem" a buyer
  could take it for a tax document.

## Consequences

- A document issued before this decision prints the new heading when it is
  printed again. Every row the law binds stays as issued
  (`tax-document/0006`).
- An accountant tells the kinds apart by the heading: a tax document names
  its kind, a "Doklad o zaplacení" is none.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > reads a VAT payer's document in Czech, every amount in crowns with haléře`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a full tax document is headed Daňový doklad on one row and names its buyer and each line's unit price without VAT`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a non-payer's receipt says so and states no rate and no recap`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a VAT payer's receipt without a buyer says it is not a tax document, keeps the seller's DIČ and states no rate, though it holds them`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a corrective tax document names the original, the day of the correction and the reason, and its total is the difference`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a refund receipt says Den vrácení and Vráceno celkem, and states no rate`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a cancelled duplicate says Duplicitní doklad and that no money went back`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a VAT payer's refund of a receipt without a buyer says it is not a tax document under its heading`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a cancelled duplicate of a receipt says Den storna and Rozdíl celkem, and that no money went back`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the business and the total of each sample print large and its heading strong, and every other row plain`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the business and the total of each corrective document print large, its heading strong, and every other row plain`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a cancelled duplicate prints Důvod: Duplicitní doklad, the duplicate's day of supply, what it takes back beyond the goods and that no money went back`
- `apps/web-app/e2e/tax-document.spec.ts > refunding one menu after a tax document replaced the receipt issues an Opravný daňový doklad of the tax document, with its buyer`
