# 0017 A refund of documented goods issues a corrective document whose kind follows its original

Status: accepted
Date: 2026-12-04

## Context

An issued document never changes (`tax-document/0002`, `tax-document/0006`).
A refund that returns goods therefore needs a document of its own: an
opravný daňový doklad, due within 15 days of the refund, with the items of
ZDPH § 45 odst. 1 (§ 42 odst. 3 and 5). Without it the merchant keeps owing
the VAT of goods it took back. Until now the payment detail only said the
document must be corrected outside the app (`tax-document/0009`).

A refund is its own record (`refund/0001`). A refund by items returns each
line at its net amount (`refund/0014`). A refund by amount returns goods up
to what the payment received less its tip (`refund/0005`), and the dialog
prefills money the payment took above its amount. The tip is refunded as a
record of its own (`refund/0011`). A refund's EET reversal belongs to the
device that recorded the refund (`eet/0009`).

Devices of one account update at different times. A refund recorded by the
first release, or by a device not yet updated, got only the warning, and
the merchant may have corrected its document outside the app.

## Decision

- A corrective document is a row of `taxDocument` like any other: its own
  number from the issuing device's series (`tax-document/0004`) and frozen
  content. The row names the refund and the document it corrects in two
  nullable columns, `refundId` and `originalDocumentId`, so queries find
  them without reading JSON.
- Its kind follows the original's frozen kind, never the account at the
  refund (`draftRefundCorrection`):

  | Original | Corrective document |
  |---|---|
  | "Zjednodušený daňový doklad", "Daňový doklad" | "Opravný daňový doklad" (`correctiveTaxDocument`) |
  | "Doklad o zaplacení", a non-payer's or one without a buyer | "Doklad o vrácení platby" (`refundReceipt`), no rate, base or VAT |

- It holds the seller and the buyer as the original holds them, its own
  number, the original's under "K dokladu", the date and time of issue, the
  day of the refund ("Den opravy", or "Den vrácení" on a "Doklad o vrácení
  platby"), the reason "Vrácení platby", each returned line or the one row
  "Vrácení části platby", per rate the difference in base, VAT and total,
  the difference in total ("Rozdíl celkem" or "Vráceno celkem", the large
  row of `tax-document/0014`) and how the money went back: "hotově",
  "kartou", "Qerko" or "jinak". Every difference is negative and printed
  with the hyphen-minus. The EET code it shows is the POK of the refund's
  reversal, never the sale's.
- What a refund corrects (`deriveRefundCorrectionState`):
  - By items, each returned line at the net amount refunded, its share of
    the line's discount coming back as a positive "Sleva", split at the
    line's rate.
  - By amount, money the payment took outside its document's base comes
    back first and corrects nothing: the original's "Přeplatek", its tip
    lines, a cash rounding up and every claim the original does not cover
    (`tax-document/0007`). An earlier refund by amount took from that money
    what it returned beyond its own correction, and one not corrected yet
    is taken to have returned it first. The rest is spread over the rates
    in proportion to what each still holds after earlier corrections, by
    the largest-remainder rule of `prorateTaxRecap`, and each share is
    split at its rate.
  - Refunds of a payment count in the order they were recorded, and two
    recorded in the same millisecond in the order of their ids.
  - A refund by amount corrects all the document still holds once it and
    the refunds before it, the tip's included, add up to the original's
    "Zaplaceno" and every claim the original does not cover. "Zaplaceno"
    is the cash handed over, which a cash claim does not record: 155,00
    back of 155,00 paid with 200,00 corrects 110,00, and 155,40 rounded
    down to 155,00 and refunded in full leaves nothing stated.
  - A refund by amount that takes back all the document lists, with no
    correction before it, lists the document's lines with negative
    quantity, as a duplicate cancel does (`tax-document/0018`). Any other
    refund by amount of a document that lists one item lists the item as a
    part, "část" with the amount, "z" and the line's whole amount, and
    leaves its pieces to a later refund by items. Any other lists the one
    row "Vrácení části platby".
  - At each rate a correction keeps the VAT its share splits into, moved
    just enough that neither the VAT nor the base passes what the rate
    still holds, and its base is the rest of its total. The correction
    that empties a rate thus takes exactly the base and the VAT left
    there, and no correction passes what the original stated by a haléř,
    in base or in VAT.
  - A tip refund corrects nothing.
  - All corrections of one document together never exceed what it listed.
  - While a payment has two standing documents, the refund corrects the one
    issued first, by its date and time of issue, then by its number, each
    compared by its characters, so every device picks the same one.
- Every refund a device of this version records carries
  `refund.issuesCorrection`, a true-or-null mark written with the refund by
  the refund module. The issuing job corrects only marked refunds, on the
  refund's own device, and only once the original exists, however late.
  Another device issues a marked refund's corrective document only at
  "Issue here", after the two waits of `tax-document/0013`, counted per
  refund. A refund without a device has no owner and waits for that press.
- An unmarked refund gets no corrective document by itself, also when its
  payment's document is issued later. Its refund detail says it was
  recorded before the app issued corrective documents and offers to issue
  one, behind the `refund` permission through `pressBehindPermission`. The
  press issues it at once on this device.
- A correction is owed for a document that exists, not for a setting. The
  job looks for corrections whenever the account holds a document, also
  after documents were switched off, and refunds move its trigger
  (`tax-document/0008`).
- Three readers of a payment's documents count only standing documents, the
  ones that correct nothing and were not cancelled (`tax-document/0018`):
  what the bill's other payments paid (`tax-document/0005`), the notice and
  the mark of two documents, and the check that stops a device from issuing
  for a documented payment. Qerko's receipt reads only the documents switch
  and stays as it is.
- Inside the lock of `tax-document/0004` a refund's correction is looked for
  through queries no screen reads (`documentIdsOfRefundQuery`,
  `refundsToCorrectQuery`), so two presses or a press beside the job leave
  one corrective document.
- The refund detail of both apps shows the refund's corrective document,
  and Finito prints it as it prints a payment's document. The payment
  detail lists each corrective document under the document it corrects.

## Alternatives considered

- **The kind from the account at the refund.** An "Opravný daňový doklad"
  against a document that stated no VAT would state a correction of VAT
  nobody owed.
- **Correcting every refund, the older ones included.** A merchant who
  corrected outside the app as the first release told them would state the
  difference twice.
- **One moment for the account from which refunds are corrected.** Devices
  update at different times, so a refund an older device records after
  that moment would be corrected as well.
- **Spreading a refund by amount over the lines.** A refund by amount of a
  part of a document of several items cannot say which goods came back. The
  difference per rate is what § 45 odst. 1 asks for.

## Consequences

- A refund by amount of a part of a document of several items lists no
  items, only "Vrácení části platby".
- A corrective document can miss the 15 days of § 42 odst. 5 while its
  original still waits. The payment detail says what the original waits
  for.
- Staff on a second device who issues a corrective document here before the
  owner's row synced makes two corrective documents for one refund, and two
  offline devices can each correct one document past what it listed. Both
  are kept. The later one is a surplus (`surplusCorrectionIds`): the payment
  detail and the refund detail name it and say it must be corrected outside
  the app, and the payment history marks the payment. The app offers no
  cancel of a corrective document.
- By its code, an older version counts a corrective document among the
  payment's documents and cannot read it, so it says the payment has two
  documents until it is updated.
- A card refund the terminal approves, and a Qerko payment Qerko cancels,
  is written with the mark by whichever device of this version settles it,
  also when an older device started it.
- Whether the day of issue may stand beside the day of the refund is
  question 4 for the tax adviser (`tax-documents-leave-experimental`).
- Since `tax-document/0019` a refund by items corrects each line by no
  more than the document still lists of it and its rate still holds, and
  what it returns beyond that corrects as a refund by amount does, in one
  corrective document that lists the lines and the row "Vrácení části
  platby". Money above the goods comes back once, whatever kind the earlier
  refunds were and in whatever order their corrective documents are
  issued.
- Since `tax-document/0022` a receipt without a buyer that a tax document
  replaced no longer stands either, so a refund recorded after it is
  corrected against the tax document.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > one refunded croissant corrects its line at 12 %: -40,18 / -4,82 / -45,00`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a refund of the tip corrects nothing`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > 1 210 Kč by amount of the 12 400 Kč dinner corrects -1 000,00 / -210,00 / -1 210,00 and keeps its buyer`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > 31 Kč by amount across 21 % and 12 % corrects -13,00 and -18,00`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a refund by amount of all the document lists takes back its lines, and after an earlier correction only the rest of the payment`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a part by amount of a one-item document lists the item as a part, and the item can still be refunded for the rest`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > returns a line's share of its discount with it`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a refund by items after one by amount corrects no more than its line's rate still holds`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > the kind follows the original, never the account: a tax document gets an Opravný daňový doklad and a receipt a Doklad o vrácení platby`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a Doklad o vrácení platby holds no rate, no base and no VAT amount`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a refund recorded by a device that issues corrective documents is due from that device`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a refund without the mark is only offered`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a refund of a payment without a document, or one already corrected, gets none`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a tip-only refund and a refund of the money a second settlement brought each get no corrective document`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > two refunds by amount that together would exceed the document correct no more than it lists`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a refund while two documents stand corrects the one issued first`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > money above the goods that arrives after a corrected refund comes back first, and a later refund of it corrects nothing`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a refund that returned money above the goods corrects nothing, and a later refund by amount corrects the goods it returns`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > a bill's tip line comes back first and corrects nothing, and the goods after it are corrected`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > of two documents issued in the same minute, the one whose number sorts first by its characters is corrected, on every device`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > the correction that empties a rate takes the rest of what the original stated, never a haléř of VAT more`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > draftRefundCorrection > a refund by amount corrects no more VAT and no more base than its rate still holds, so the refund after it never turns a sign`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > surplusCorrectionIds > finds nothing for corrections within what the document listed`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > surplusCorrectionIds > a refund corrected twice: the later correction is the surplus`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > surplusCorrectionIds > of two corrections of one refund issued in the same minute, the one whose number sorts first by its characters stands, in whatever order they arrive`
- `packages/core/src/modules/refund/refund-switchio-actions.test.ts > refund to the card through SwitchioPay > a refund to the card the terminal approved is marked as one whose device issues its corrective document`
- `packages/core/src/modules/refund/refund-qerko-payment-actions.test.ts > refundQerkoPayment > a refund Qerko cancelled is marked as one whose device issues its corrective document`
- `packages/app-shared/src/payment-documents.test.ts > refundDocumentNotices > names a refund's surplus corrective document and sends it outside the app`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > the offer for a refund an older app recorded asks for the refund permission before it issues`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > issue here of a refund's corrective document asks for the confirm permission before it issues`
- `packages/core/src/modules/tax-document/tax-document-correction-utils.test.ts > deriveRefundCorrectionState > waits while a correction of its original cannot be read, so it never corrects twice`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > lists each corrective document under the document it corrects, with its refund's reversal code and never the sale's`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > says it cannot read a corrective document from a newer app, and still shows the document it corrects`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a corrective tax document names the original, the day of the correction and the reason, and its total is the difference`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a refund receipt says Den vrácení and Vráceno celkem, and states no rate`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a correction by amount lists the one row Vrácení části platby, and each way the money went back is named`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > a reversed discount on a returned line reads as a positive Sleva`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a refund of one croissant by items prints an Opravný daňový doklad with the original's number and each figure negative`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a refund by amount of a full tax document prints its buyer, one row Vrácení části platby and the recap as labeled rows`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a non-payer's refund prints a Doklad o vrácení platby with Den vrácení and Vráceno celkem, and no VAT`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the business and the total of each corrective document print large, its heading strong, and every other row plain`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > every negative amount of a corrective document is written with the hyphen-minus`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a difference of 45 Kč back prints as -45,00 in every printer characters option`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund on another device than the payment's is corrected by the refund's device, in its own series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > 1× Tiramisu by items on the tablet and 240 Kč by amount on the till, issued till first, hold the 150,00 kept, as in the order recorded`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: money above the goods comes back once > a 650 document with a 50 Kč tip line holds the 200,00 kept after 1× Tiramisu twice by items and 100 Kč by amount, issued in reverse on three devices`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund recorded by an updated device is corrected without staff action, once`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund without a device waits for issue here, and the device where staff presses issues it in its own series`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund before the buyer was entered is corrected by the refund's device alone, after the Daňový doklad for the whole goods`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund after documents were switched off is still corrected`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund after the sídlo changed holds the sídlo of the original`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a non-payer's receipt refunded after the account became a VAT payer gets a Doklad o vrácení platby without VAT`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > change left in cash comes back before any goods: 155,00 back of 155,00 paid with 200,00 corrects 110,00`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > 155,40 in cash rounded down to 155,00 and refunded in full is corrected for all 155,40 its document states`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > 155,60 in cash rounded up to 156,00 returns its rounding first: 100,00 back corrects 99,60, and the last 56,00 corrects the 56,00 its document still states`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund of a payment without a document gets none`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund an older app recorded gets none by itself, also when its payment's document is issued later, and its press issues it on this device`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a refund a device recorded before it updated stays uncorrected beside one an updated device recorded`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > the trigger moves when a refund arrives`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: a payment's standing documents > a refund's corrective document of an earlier payment leaves the rest of its bill listing what it paid`
- `packages/app-shared/src/payment-documents.test.ts > refundDocumentNotices > says a refund an older app recorded can be corrected here unless its document was corrected outside the app`
- `packages/app-shared/src/payment-documents.test.ts > refundDocumentNotices > says which device issues a refund's corrective document, and that it did not once issue here is offered`
- `packages/app-shared/src/payment-documents.test.ts > refundDocumentNotices > says nothing beside a corrective document, or for a refund that corrects nothing`
- `packages/app-shared/src/payment-documents.test.ts > paymentDocumentNotices > says how much arrived after the document, and nothing of a refund, which corrects the document itself`
- `packages/app-shared/src/payment-documents.test.ts > pressBehindPermission > acts behind the permission it is given, asking it for the press's own action`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > shows a refund's corrective document with its own number, the original's and the reversal's EET code`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > shows nothing for a refund without a corrective document to show, offer or wait for`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > offers to issue the corrective document of a refund an older app recorded`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > names the device that issues a refund's corrective document, and offers to issue it here once both waits passed`
- `apps/web-app/src/features/activity/refund-detail-documents.test.tsx > RefundDetailDocuments > shows nothing on a demo account`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > lists a refund's corrective document under the document it corrects, with the reversal's EET code and never the sale's`
- `apps/native-app/src/features/shared/use-print-document.test.ts > Print sends a refund's corrective document as issued, with its own number, the original's and -45,00`
- `apps/web-app/e2e/tax-document.spec.ts > refunding one of two croissants issues an Opravný daňový doklad, read on the refund detail with both numbers and -45,00`
- `apps/web-app/e2e/tax-document.spec.ts > refunding a non-payer's espresso issues a Doklad o vrácení platby without VAT`
