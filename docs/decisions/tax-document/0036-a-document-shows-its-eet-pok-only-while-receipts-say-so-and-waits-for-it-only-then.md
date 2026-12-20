# 0036 A document shows its EET POK only while Receipts say so, and waits for it only then

Status: accepted
Date: 2026-12-20

## Context

A document EET reports showed its sale's or its reversal's POK, and its
print and PDF waited up to 10 s for it (eet/0023). Under zákon
č. 180/2026 Sb. the POK on a receipt is voluntary (`docs/eet.md`, "The code
a tax document shows"): EET is sent the sale either way, and the document
is whole without the code. Most merchants do not want a long code on every
receipt, nor a guest waiting at the counter for it. The product owner
decided on 2026-12-20 that the POK is a setting of Receipts, off unless
switched on, and that it applies to every document as it is drawn.

## Decision

- The account's `documentShowsEetCode` says whether documents show their
  POK; `null`, an unloaded or unsynced settings row and `0` all mean they do
  not (`documentShowsEetCode`). Finito's Receipts offers the switch, with a
  note that the POK on a receipt is not required, whether or not EET is on.
- It is read whenever a document is drawn, never frozen into the document:
  on its screen, its print, its PDF, a browser print and a digital receipt
  as it is sent (document-link/0010). A document issued before the switch
  changed follows it too.
- While documents do not show the POK, a document has no EET row
  (`documentEetShown`): no "EET POK", no "EET: čeká na potvrzení", and its
  print and hand-out wait for nothing.
- While they show it, eet/0023 holds as it was: a document EET reports is
  printed or handed out once EET answered with a POK or is out — its last
  attempt failed or was rejected, an attempt went unanswered, or 10 s
  (`EET_PRINT_WAIT_MS`) passed since the document was issued or this device
  first showed it, whichever was earlier (`documentEetSeenAt`). Until then
  the presses say "Sending to EET…" and enable themselves at the deadline.
  A document printed while EET is out prints "EET: čeká na potvrzení" where
  "EET POK" goes, and a later copy prints the POK. A rejected sale does not
  hold the print. A document EET does not report prints at once with no EET
  row.
- The app's own EET screens — the payment's EET card and history, a
  refund's reversal, the EET log and the sales waiting for EET — show the
  POK whatever the switch says: they are not the document.

## Alternatives considered

- **Freezing the choice into the document at its issue**, as its footer is
  (tax-document/0025): a copy would always match the first paper, but a
  merchant who changes their mind could not reprint an older document the
  new way. Rejected by the product owner.
- **On by default**: every account would keep printing a code the law no
  longer asks for until someone found the switch.
- **Showing the switch only while EET is on**: the merchant could not set
  the receipt up before switching EET on.

## Consequences

- A copy of a document can differ from its first paper by the EET block.
- Payky has no Receipts screen; it reads the account's setting, which
  Finito sets, and shows no POK until then.
- An older version ignores the column and shows the POK as before.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is the POK once EET confirmed the sale or the reversal`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is sending until 10 s after the document was issued, while nothing says EET is out`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > counts its 10 s from when this device first saw it when that was earlier, as when another device's clock pushed the document's createdAt ahead`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is waiting at once after $name`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > documentEet > is none for a document EET does not report, and for a sale EET never sends`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > saleDocumentEet > is never the code of an extra money sale or of another settlement's sale`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > saleDocumentEet > waits for a sale not created yet only while EET is to report the payment`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > correctionEet > is its refund's reversal, due while the payment has a sale EET is sent`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > correctionEet > is none for a cancellation, which has no refund to reverse`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > says EET is waiting for its confirmation while the document is sent or EET is out`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a document EET has not confirmed prints EET: čeká na potvrzení where the code goes, on one row, and a later copy prints the code`
- `packages/app-shared/src/payment-documents.test.ts > paymentEetDue > is due for a payment EET covers and its group's policy reports, as the EET job decides it`
- `packages/app-shared/src/payment-documents.test.ts > paymentEetDue > is not due while EET is off, for a payment before EET was switched on, or a group EET never reports`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > holds the print while the document is sent to EET, and offers it by itself at the deadline, printing EET: čeká na potvrzení`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > documentShowsEetCode > shows the POK only once switched on, not while unset or unloaded`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > shows no EET row and waits for no POK, a sale's or a reversal's, while documents do not show it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > issuedDocumentOf > shows no EET row while documents do not show the POK, read as it is drawn`
- `apps/web-app/src/features/activity/payment-detail-documents.test.tsx > PaymentDetailDocuments > shows no EET code while documents do not show it`
