# 0006 A document is frozen at issue, and the merchant's own copy is the database export

Status: accepted
Date: 2026-12-03

## Context

A tax document must keep the authenticity of its origin, the integrity of
its content and its legibility from issue to the end of its retention
(ZDPH § 34 odst. 1), which is 10 years (§ 35 odst. 2). The issuer may keep
its copy electronically, as the source data any copy can be printed from
(§ 35a). GFŘ calls a thermal print on its own unfit for that time, so the
paper is the guest's copy and the merchant needs one of its own.

A document names the seller (§ 29 odst. 1 písm. a), b), odst. 4, OZ § 435
odst. 1), the day of issue (písm. g)) and the day of the supply when it
differs (písm. h)). A service is supplied on the day it is provided or the
day its document is issued, whichever comes first (§ 21 odst. 3).

Everything a document shows lives in rows that move: the merchant renames an
item or a rate, edits the identity, becomes a VAT payer, and another device
takes a line off the bill. No rule requires a document to be in Czech
(§ 35 odst. 5), but it is a statement to a Czech tax authority.

## Decision

- Everything a document shows is frozen at issue in one JSON column of its
  row, read and written through `jsonCodec(TaxDocumentContentSchema)`: the
  kind, the number, the day and time of issue, the day of the supply, the
  seller as the business identity held it at issue, the lines with name,
  quantity, amount, discount, rate and rate name, the tip lines, the recap,
  the rows below the goods total and the payment method.
- Beside each line the content keeps the ids it came from, the `item` row
  and the catalog item. Nothing shows them. `tax-document/0005` matches
  lines by them.
- The content names the transaction that settled the payment, as the
  issuing device saw it, so the document keeps pointing at the settlement it
  was issued for when an earlier claim syncs later.
- Showing a document reads only its row and, for the EET code, the sale's
  confirmation (`docs/eet.md`). No action changes or deletes a document
  (`tax-document/0002`).
- Dates are in Europe/Prague, whatever the device's time zone. The day and
  time of issue are the issuing moment. The day of the supply is the day
  the payment was created, held only when it differs from the day of issue.
- The seller leads with the account's public name only where it differs
  from the registered name.
- The document's own wording is Czech in every language of the app:
  `documentText` turns a content into its heading, seller, lines, recap and
  rows, for both apps and for print. What the payment detail says around a
  document is translated like every other label.
- The merchant's own copy outside Evolu is the database export both apps
  already have.

## Alternatives considered

- **Showing the document from the live rows, with a hash to prove it.** The
  live rows move, and a hash cannot bring the old content back.
- **Translating the document with the app's language.** One payment would
  read as two documents on two devices, and the print would differ from the
  screen.

## Consequences

- Evolu is not a 10-year archive: losing the account loses its documents.
  An export for the accountant is a later change, and until then the
  database export is the copy the merchant keeps.
- The device's clock decides the time of issue, as it decides EET's
  `dat_trzby`.
- The content schema is append only for 10 years: a field can be added and
  never removed or given another meaning.
- Every later print of a document comes from the same frozen row.

## Enforced by

- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: an issued document never changes > a rate rename, an identity edit and a VAT-payer change after issue leave the document as it was`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: what the document lists > a catalog rename and a line taken off the bill after issue leave the document as it was`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > leads with the public name only where it differs from the registered one`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > waits for the identity while a value is missing`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > issueDraft > holds the day of the supply only when it differs from the day of issue`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > issueDraft > reads Czech time on a device set to London time`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > reads a VAT payer's document in Czech, every amount in crowns with haléře`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a non-payer's receipt says so and states no rate and no recap`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a line at the zero rate is exempt, on a recap row with its total alone`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > holds the day of the supply, the dodatek, the establishment and money above the goods when the document has them`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows a payment's document as it was issued, also while documents are off`
