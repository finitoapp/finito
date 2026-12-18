# 0019 A payment of part of a bill names its items, and short money is documented for what it brought

Status: accepted
Date: 2026-12-04

## Context

A document lists what its payment paid and waits while the lines do not
add up to the payment's goods (`tax-document/0005`). Two kinds of payment
never add up by themselves:

- money that arrived short, such as a 300 Kč transfer for a 1 200 Kč
  payment, which reads Paid once it is claimed (`docs/bill-payment-states.md`)
- the rest of a bill whose earlier money has no document, such as a
  transfer taken before documents were switched on

The first release sent the merchant outside the app for both
(`tax-document/0009`). A document is owed within 15 days (ZDPH § 28
odst. 8) and states the scope and subject of the supply (§ 29 odst. 1
písm. f)). The product owner decided on 2026-11-22 that a document names
its items and never takes a proportional share of the bill.

The till charges chosen items by splitting the bill, whose payment then
covers its bill whole (payment/0028). What staff gives for a document is
one input row per payment, and the device that gave it last owns the
document (`tax-document/0012`). A refund by items returns each line at its
net amount (refund/0014), and the corrective document follows it
(`tax-document/0017`).

## Decision

- The payment detail of a document that waits for its items, and of a
  paid payment whose money brought less than its goods, offers the lines of
  the bill no other payment paid, each with what is left of it. Staff
  names whole pieces of a line or an amount of it. Each choice is valued
  and checked against what is left of its line in one step (`nameChoice`):
  a line asked for more than is left says so and counts for nothing, and
  so does a line whose entry names neither whole pieces nor an amount. The
  sum still to be named shows as staff types, and Save stays off until
  every line names something that fits and the choice adds up to what the
  payment took for goods: its amount less its tip, or for short money the money it brought
  less its tip. Save asks the `confirm` permission through
  `pressBehindPermission`, then asks whether to save the items, since the
  document issued from them never changes, and stays off after a save
  that went through.
- Naming is offered only while the goods lines left can reach what the
  payment took for goods (`itemNaming`). A bill's tip lines are never named
  and stay with the rest of the bill, so a payment whose goods lines left
  cannot reach it is not named here.
- The choice is the `namedItems` key of the payment's input row, optional
  on read like `buyer` (`TaxDocumentInputSchema`). Each named item is a
  line's `item` id with either its pieces, their amount and their share of
  the line's discount, or an amount of the line's net amount. Pieces are
  valued once, when they are named, against what is left of the line, by
  the rule a refund of items uses (`calculateRefundLineAmount`): each share
  is rounded and the last pieces of a line take what is left of it, so the
  three pieces of a 100,00 Kč line named for three payments come to 33,33,
  33,33 and 33,34.
- `nameItems` takes the lock of `tax-document/0004`, reads the payment
  again, and refuses with a `Result` error:

  | The choice | Refused as |
  |---|---|
  | is not whole positive pieces or a positive amount, or names one line twice | `MalformedItemChoice`, before anything is valued |
  | comes while the payment's document waits for no items and it did not bring less than it asked, once its document stands, while another document or input of the bill comes from a newer version, while the goods lines left cannot reach what it took for goods, or for money that brought no more than its tip | `NoItemsToName` |
  | names more pieces or more money of a line than is left, pieces of a line another payment paid part of by amount, or a line that is not among the lines left, as when another payment named it meanwhile | `ItemPaidByAnotherPayment` |
  | does not add up to what the payment took for goods | `NamedItemsDoNotAddUp`, with the amount still to be named |
  | comes over an input row this version cannot read | `UnreadableDocumentInput` |

  The lines it may name are the ones the payment's own state offers, so a
  payment whose document is due by itself, a keypad sale settled on the
  till or a rest that naming another payment freed, is never named by
  another device.

  A refused choice writes nothing. Otherwise the save keeps what the row
  already holds, writes `deviceId` and `givenAt`, and writes the document
  in the same batch when nothing else holds it. The device where staff
  named the items owns the document, as for any input (`tax-document/0012`).
- What is left for a payment is its frozen lines less what the bill's
  other payments paid: the lines of their standing documents, and the items
  named for a payment whose document is still to come (`linesOfPayment`).
  The rest of a line another payment paid by amount is itself an amount of
  the line. Tip lines are never named and stay with the rest of the bill.
- A document is drawn from named items only while they fit within what is
  left for the payment. Items another payment's items took since wait for
  the items to be named again.
- Short money is documented for what it brought. Its goods are the money
  claimed so far less the tip, its document covers every claim so far, and
  its payment method is that of its first claim. It is issued only once its
  items are named, by the device where they were named. Short money that
  brought no more than its tip paid no goods and gets no document. Its
  payment detail says it brought less than it asked, and nothing more.
- A payment is judged against the documents moment by the moment it first
  read Paid: its first claim, or `confirmedPaidAt` for a canceled payment
  staff confirmed later (`firstPaidAt`). A payment first claimed before
  documents were switched on gets no document and offers no naming, also
  when more money claimed later settles it.
- Naming the items of one payment can make another payment's document
  possible. That document is issued by its own owner and by no other
  (`tax-document/0003`).
- A line of which a payment paid an amount is laid out with "část", the
  amount paid, "z" and the line's whole amount in place of the quantity and
  the unit price, followed by its rate, and its VAT is split from the amount
  paid at the line's rate:

  | The part and its rate | Rows under the name |
  |---|---|
  | fit 32 characters together | `  část 50,00 z 400,00  DPH 12 %`, and the amount on a row of its own when it no longer fits beside them |
  | do not fit | `  část 1 250,00 z 12 400,00`, then `  DPH 21 %` with the amount on the right |
  | the part alone is wider than 32 characters | `  část 1 234 567,89`, then `  z 12 345 678,90`, then the rate with the amount on the right |

- A refund by items corrects each returned line by no more than the
  document still lists of it, in pieces and in amount, after earlier
  corrections, and by no more than the line's rate still holds. What the
  refund returns beyond what its lines corrected corrects the document as a
  refund by amount does (`tax-document/0017`): money above the goods first,
  the rest spread over what each rate still holds once the lines are
  corrected. Such a corrective document lists its lines and the row
  "Vrácení části platby" (`corrects: "linesAndPartOfPayment"`).
- Money above the goods comes back first and once, whatever kind the
  earlier refunds of the payment were. An earlier refund counts for its
  amount less what its corrective document corrected. An earlier refund by
  items still without one counts for its amount less what its lines can
  still correct of the document, and the draft of a later refund sees
  those lines as corrected, so a corrective document issued before an
  earlier one never takes what the earlier one's lines need, and no
  document states less than was kept, in whatever order the corrective
  documents are issued. An earlier refund by amount still without one
  counts whole, as `tax-document/0017` says.
- Where the items cannot be named here, because another document or input
  of the bill comes from a newer version of the app or the goods lines left
  cannot reach what the payment took for goods, the payment detail says to
  issue the document outside the app, for short money as for a document
  that waits.

## Alternatives considered

- **A proportional share of the bill.** Rejected by the product owner on
  2026-11-22: a document names its items.
- **A till flow that charges chosen items.** Splitting the bill already
  does it, and its payment covers its bill whole. A second way would narrow
  payment/0028 for no gain.
- **Valuing pieces when a document is drawn.** A payment's pieces would be
  worth a different amount depending on which other payment of the bill was
  read first, and the pieces of a line could stop adding up to it.
- **The named items in a row of their own.** A part payment above
  10 000 Kč needs its items and its buyer, and the device that gave the
  last of them owns the document. Two rows could leave the items under one
  device and the buyer under another (`tax-document/0012`).
- **Issuing short money by itself when what is left equals what it
  brought.** The money may have paid other items than the ones left, and
  only staff knows which.

## Consequences

- Short money from before documents were switched on never gets a
  document. A payment settled from the documents moment on by a second
  claim, after a first claim before it, gets none either.
- Money claimed for a payment after its document was issued has no
  document, and the payment detail says how much (`tax-document/0001`). The
  usual course is to charge the rest as a new payment, whose document then
  issues by itself.
- A payment that brought less than it asked carries no mark in the payment
  history, as before. Its payment detail offers the chooser, unless it
  brought no more than its tip.
- A refund by amount recorded while an earlier refund by items still owes
  its corrective document corrects only the goods it returned. Once the
  earlier one is issued, the two add up to the goods returned.
- Two devices that name the same piece of a line for two payments of one
  bill while they cannot see each other each issue a document that lists
  it, so the bill's documents list it twice. It takes two people naming two
  payments of one bill offline at once. The app offers no cancel of either.
- An older version reads a part of a line as all of the line's pieces, so
  on such a device the rest of that line is missing from what is left, and
  the rest's document waits there until the device is updated.
- Staff may never name the items, and the document then misses the 15
  days. The payment detail says what the document waits for. A
  notification is left for a follow-up.
- A line in another unit than pieces is named by a quantity of up to three
  decimals instead of whole pieces (`catalog/0018`).

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > a named amount of a line is a part of the line, of the line's whole amount`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > the rest after a payment named 1× Pizza and 50 Kč of the Tiramisu is 1× Pizza, 5× Pivo and 350 Kč of the Tiramisu`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > values pieces as a refund of items does: each share rounded and the last pieces take the rest, so the pieces of a line add up to it`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > names a choice only when it takes no more than is left of its line, so no choice is valued that does not fit`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > takes whole positive pieces or a positive amount, and each line once`
- `packages/core/src/modules/tax-document/tax-document-line-utils.test.ts > named items > fit only what is left of a line: never an item another payment paid, more pieces or more money than is left, pieces of a line paid by amount, or a line named twice`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > waits for named items when the lines do not add up to the payment's goods`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > short money waits for what it paid to be named, and the 300 Kč named as 1× Pizza and 50 Kč of the Tiramisu is documented for 300,00 by the device that named it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > the rest of 900 Kč after the 300 Kč named as 1× Pizza and 50 Kč of the Tiramisu lists 1× Pizza, 5× Pivo and 350 Kč of the Tiramisu, issued by its own owner`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > the rest waits while the items of another payment of its bill cannot be read, and another payment's input that names no items takes nothing`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > a payment of a bill whose every line another payment paid has nothing to name, and waits`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > named items that another payment's named items took since wait for the items to be named again`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > short money that brought no more than its tip gets no document and offers nothing, and money above its tip is named`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > short money whose goods lines left cannot reach what it brought cannot be named here, and can once they reach it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > a tip line is never named and stays with the rest of the bill`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > itemsToName > offers the items of a part payment and of short money, and nothing for any other state`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: named items > a payment first claimed before the documents moment gets none and offers no naming, also when more is claimed after it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > leaves the document of short money as it was, and says the 900 Kč claimed after it has none`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > money below the goods counts every claim, and the first of them is the moment the payment was first paid`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a canceled payment staff confirmed later was first paid when it was confirmed, also while its money is short`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a VAT payer > splits a part of a line from the amount paid at the line's rate, and keeps the line's whole amount`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a part of a line reads část, the amount paid, z and the line's whole amount, with its rate, and a correction of it reads the part back`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a correction of lines and part of the payment lists its lines and the one row Vrácení části platby`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a simplified document of short money lays a part of a line out as část, the amount paid, z and the line's whole amount, beside its rate`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a part that leaves no room for its rate moves the rate to the next row, with the amount beside it`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a part wider than the row puts z and the line's whole amount on a row of its own, and never breaks an amount`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a part of a line on a full tax document names its buyer and keeps the line's unit price without VAT under the part`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a part of a line on a receipt without a buyer states no rate, with the amount on a row of its own`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a refund of a line the document lists a part of prints the part back and the rest as Vrácení části platby`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > the Tiramisu line refunded for 200 Kč from a document that lists 50,00 of it corrects -50,00 of the Tiramisu, and the other 150,00 as a refund by amount at the Pizza's rate`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > two pizzas refunded from a document that lists one correct one pizza, and the rest as a refund by amount within what the document still holds`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a refund by items after one by amount corrects by amount what the line's rate no longer holds, so 250 of 300 refunded leaves the document holding 50,00`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > the device where staff names what a 300 Kč transfer of a 1 200 Kč payment paid issues its document at once, and the rest charged after it is issued by the till without staff action`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > the rest of 800 Kč after a 400 Kč transfer taken before documents were on is issued at once with exactly the items staff names for it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > refuses a choice that does not add up, an item another payment paid and a change after the document was issued: no document comes of them, and the one issued stays the only one`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > of two devices that name the items at once, one device's whole choice stands and that device issues`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > the three pieces of a 100,00 Kč line, named one by one for three payments, add up to 100,00`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > a device that holds another device's named items without the document issues nothing`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > a rest settled on the till before the short money was named is issued by the till alone, after the phone issued the short money's document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > refuses half a piece, no pieces, a negative amount and a line named twice before it values anything, and no document comes of them`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > a keypad sale settled on the till is not its items' to name: the phone is refused, writes nothing, and the till issues its document`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > a chooser left open for the rest that naming the short money freed names nothing, and the till alone issues the rest`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff names the items of a part payment > the rest of a bill is issued by its own owner while the items named for the first payment wait with its document for a buyer`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > 1× Tiramisu by items and then 150 Kč by amount return the 100 Kč above the goods once, and 350 of 400 refunded leaves the document holding 50,00`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > the Pivo the document never listed, refunded by items, takes money above the goods, so 700 Kč by amount after it corrects 100,00 and leaves 200,00`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > a refund by amount while an earlier refund by items still owes its corrective document corrects no more than the goods it returned, and the two add up once the earlier one is issued`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > 150 Kč by amount and then 1× Tiramisu by items also leave the document holding the 50,00 kept`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > 1× Tiramisu by items on the tablet and 240 Kč by amount on the till, issued till first, hold the 150,00 kept, as in the order recorded`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > a 650 document with a 50 Kč tip line holds the 200,00 kept after 1× Tiramisu twice by items and 100 Kč by amount, issued in reverse on three devices`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says a document waits for its items, and never sends it outside the app while they can be named here`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says what else a document waits for and that it must be issued outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says short money whose items cannot be named here must be documented outside the app`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says money that brought no more than its tip brought less than it asked, and nothing more, since no document is owed`
- `packages/app-shared/src/payment-documents.test.ts > namedItemsRefusal > says why named items were not saved, and nothing once they were`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > draws a part of a line as the printer prints it, beside its rate or with the rate on the next row`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > offers the lines left, names whole pieces and an amount of a line, and saving after its question issues the document with exactly those items`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > a choice that does not add up keeps Save off and says how much is still to be named, or named too much`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > items another payment of the bill named meanwhile are refused, and nothing is issued`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > items of a payment whose document another device already issued are refused, and its document stays the only one`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > a device without the permission asks no question and issues nothing`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > pieces above the pieces left of a line say so, count for nothing still to be named and keep Save off`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > an amount above what is left of a line says so and keeps Save off, though the sum would add up`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > two presses name the items once, and Save stays off after the save`
- `apps/web-app/src/features/activity/payment-detail-items.test.tsx > PaymentDetailItems > an entry that names nothing says so on its line and keeps Save off, though the other lines add up`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > offers to name what a payment that brought less paid, never outside the app, and no longer once its document is issued`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > says the items of a payment of part of its bill must be named, outside the app`
- `apps/web-app/e2e/tax-document.spec.ts > a 300 Kč transfer for a 1 200 Kč payment gets a document for the items staff names, and the rest charged after it gets its own without naming anything`
