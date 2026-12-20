# 0023 A document is headed by what happened to the money, and names its kind below

Status: superseded by tax-document/0037
Date: 2026-12-08

## Context

A document was headed by its kind under the VAT act, so a guest who got
money back read "Opravný daňový doklad" at the top of the paper. That
heading is for the buyer's accountant, and the guest does not know what it
means.

The VAT act binds a document's content, not its title. "Daňovým dokladem
je písemnost, která splňuje podmínky stanovené v tomto zákoně" (§ 26
odst. 1), and those conditions are lists of údaje: of a tax document
(§ 29 odst. 1 písm. a) to l)), of a simplified one (§ 30a) and of a
corrective one (§ 45 odst. 1 písm. a) to k)). None of them is a title, and
§ 45 uses "opravný daňový doklad" as the name of the document in law, not
as wording to print. The only fixed phrases of § 26 to § 35a are those of
§ 29 odst. 2 for self-billing, reverse charge, a new means of transport
and a triangular trade, none of which a café issues. Read on
zakonyprolidi.cz, verze 69, on 2026-12-08; the text from 1. 1. 2027 is the
same for these paragraphs (`research.md` of `tax-document-after-payment`).
GFŘ reads it the same way: "Obsahem daňového dokladu se rozumí náležitosti
daňového dokladu ve smyslu § 29 a násl. zákona o DPH", and a document with
údaje "nad rámec povinných náležitostí" stays intact while those are
unchanged (Informace GFŘ k pravidlům fakturace, č. j.
10148/13/7001-21000-506729, part 4). KPMG reports the Ministry of Finance
and GFŘ confirming informally in 2011 that "Označení „opravný daňový
doklad“ tedy není na daném dokladu nutno uvádět" (finance.cz, 1. 6. 2011). The 2011 amendment
replaced "dobropis" and "vrubopis" with "opravný daňový doklad" and set no
title for it either. A non-payer's document must state no VAT and must not
call itself a tax document (§ 108 odst. 4 písm. g)). ZOS § 16 and the EET
act of 2027 (zákon č. 180/2026 Sb.) set no title, and the EET act sets no
receipt at all.

A duplicate cancel (`tax-document/0018`) of a document without VAT took the
labels of a refund, "Den vrácení" and "Vráceno celkem", though no money
went back.

## Decision

- A document's heading is one or two strong rows, drawn by `documentText`
  from its frozen content at every way out.
- The first row says what happened to the money: "Doklad o zaplacení" on a
  document of a payment, "Doklad o vrácení platby" on the corrective
  document of a refund, "Storno dokladu" on the corrective document of a
  duplicate cancel.
- The second row, `taxStatus`, names the kind where it has one:
  "Zjednodušený daňový doklad", "Daňový doklad" or "Opravný daňový doklad".
  A VAT payer's receipt without a buyer (`tax-document/0016`) and its
  refund or cancel say "Není daňovým dokladem" there, read from the
  seller's DIČ, as the seller's rows are. A non-payer's receipt and its
  refund have no second row.
- A duplicate cancel of a document without VAT reads "Den storna" and
  "Rozdíl celkem". A corrective tax document keeps "Den opravy" and
  "Rozdíl celkem" for both reasons, the words of § 45.

## Alternatives considered

- **One heading, "Doklad o zaplacení" or "Doklad o vrácení platby", with no
  kind.** A document a buyer may deduct VAT from and one that says "Není
  daňovým dokladem" would share a title, and the accountant would have to
  read the recap to tell them apart.
- **The kind as the heading.** The row the guest reads first is the one
  the guest understands least.
- **"Zrušení dokladu" for the cancel.** Staff and guests say "storno".
- **A series of its own for corrective documents.** The law asks only for
  a unique number, and more series are allowed. A second series would need
  a second serial kept per device and year, and the second heading row
  already says what the document is.
- **A jurisdiction layer for other EU countries.** Under the VAT directive
  a corrective document is an invoice (art. 219), and art. 226 and art.
  226b set content, not a title, so the content of a document is already
  the EU's. What differs per country is the till: in Slovakia, Austria,
  Germany, Poland, Hungary, Italy and Croatia a receipt is issued through a
  certified fiscal device or service. A second country is a fiscal
  integration with its own certification, and an interface with one
  implementation would cost every reader a hop for no variant. The Czech
  parts a second country replaces are `documentsAreOffered`,
  `simplifiedDocumentGoodsLimit`, the `"CZK"` of a draft and the strings
  of `tax-document-text.ts`.

## Consequences

- A guest reads "Doklad o vrácení platby" on money back, and the
  accountant reads "Opravný daňový doklad" on the row below.
- A document issued before this decision prints the new heading when it is
  printed again. Every row the law binds stays as issued
  (`tax-document/0006`), which is what keeps a document intact in GFŘ's
  reading, as a reprint already starts with today's image
  (`tax-document/0015`).
- The tax adviser confirms the reading of § 26, § 29 and § 45 with the
  rest of the stack (question 14 of `tax-documents-leave-experimental`).
- A correction without money back, such as a wrong rate or a discount
  after the sale, still has no way in the app.
- Records and test titles written before this decision name a kind by its
  old heading, so their "Doklad o vrácení platby" is a `refundReceipt` and
  their "Opravný daňový doklad" a `correctiveTaxDocument` (`tax-document/0017`).
- Corrective documents keep their numbers from the account's one series
  (`tax-document/0004`), and documents stay Czech
  (`business-identity/0004`).

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > reads a VAT payer's document in Czech, every amount in crowns with haléře`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a full tax document says Daňový doklad under Doklad o zaplacení and names its buyer and each line's unit price without VAT`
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
