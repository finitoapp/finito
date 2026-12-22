# 0038 The tip, the change left in cash included, the cash rounding and money above the goods sit outside the base

Status: accepted
Date: 2026-12-22

## Context

A payment often brings other money than the price of its goods:

- A CZK cash payment rounds its goods to the whole crown (`payment/0002`).
  Rounding the total to the whole crown is outside the tax base (ZDPH § 36
  odst. 5).
- A tip the guest gives of their own will is not consideration, so it is
  outside the base (§ 4 odst. 1 písm. a), CJEU C-16/93 Tolsma). A charge the
  guest must pay is inside it.
- A guest can leave the change, and a transfer can be larger than the
  payment. `payment/0043` makes the change left in cash the tip, whether or not a
  tip was chosen, and `eet/0012` reports a larger
  transfer's surplus as extra money.

A simplified tax document is allowed while "celková částka za plnění na
daňovém dokladu není vyšší než 10000 Kč" (§ 30 odst. 1). The Act does not
say whether that includes VAT. GFŘ's methodology for the kontrolní hlášení
reads it as "včetně daně".

## Decision

- A document's **goods total** is the total of its lines, net of their
  discounts, with the bill's tip lines left out. Only it enters a rate and
  a base.
- Below the goods total a document shows, each only when it is not zero:

  | Row | Value |
  |---|---|
  | Zaokrouhlení | a cash payment's goods rounded to the whole crown, less their exact amount |
  | Spropitné | the tip the payment received (`payment/0043`, `payment/0018`), plus the bill's tip lines |
  | Přeplatek | what the settlement brought above the goods, the rounding and the tip |
  | Zaplaceno | what the settlement brought, always shown |

- The change the guest leaves on a cash payment is the tip (`payment/0043`).
  "Přeplatek" is what a transfer or another payment brought above it.
- The 10 000 Kč limit is measured on the goods total, which includes VAT. A
  tip, a tip line, the rounding and money above the goods do not count
  towards it. Above it a VAT payer's document waits for its buyer.
- `payment/0043` and `eet/0020` stand and keep deciding what EET is sent.
  EET records the money received. The document states the supply: no line
  and no rate carries money above the price, so it sits outside every base.
- The document names how its settlement was paid: "hotově", "kartou" for
  either card terminal, "převodem", "Qerko", and "bitcoinem" for Lightning,
  Spark, Cashu and an on-chain payment. Every amount is in CZK, also for a
  payment in bitcoin (§ 36 odst. 6 písm. e)).

## Alternatives considered

- **The change left without a tip as "Přeplatek"** (`tax-document/0007`).
  The merchant counts it as a tip (`payment/0043`).
- **The limit measured without VAT.** GFŘ's guidance reads it with VAT, and
  the stricter reading can only issue fewer simplified documents.

## Consequences

- For one payment the amount EET was sent and the document's goods total
  can differ, by the tip and the cash rounding.
- A document issued before keeps its "Přeplatek" for change left in cash. A
  refund of the whole payment returns that change as the tip and corrects
  all of the goods. A refund of a part of the goods, without the tip, still
  returns the "Přeplatek" its document states first.
- The tip line of the cart is for a tip the guest gives of their own will.
  A merchant who charges for service sells it as an item with a rate.
- The label "Přeplatek" and this treatment are on the tax adviser's list
  (`tax-documents-leave-experimental`), and so is the reading of the limit,
  which rests on guidance and not on § 30.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > cash with a tip rounds the goods and keeps the tip outside the recap`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > the change left on a cash payment with a tip joins the tip`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > the change left on a cash payment without a tip is a tip`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > the change a document calls an overpayment, refunded as the tip, leaves the goods refunded with it corrected in full`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > cash with no amount typed in is paid as charged and rounded`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > a tip line of the cart is a tip beside the goods total`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the rows below the goods total > a transfer larger than the payment shows what it brought above the goods`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > stays a simplified document for goods of 9 950 Kč beside a 100 Kč tip line`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > waits for its buyer above 10 000 Kč of goods`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the payment method on a document > names a payment settled through %s`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > shows a discount under its line, and below the total only the rows that are not zero`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > names Qerko and bitcoin, and ends with the EET code once there is one`
