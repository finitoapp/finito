# 0027 A payment gets a document by its method group's policy: always, never or asked

Status: accepted
Date: 2026-12-16

## Context

`tax-document/0001` gave every settled CZK payment a document by itself.
The merchant wants to choose (2026-12-16): a card payment may need a
document every time while a guest paying cash rarely wants one, and some
payments need none. "Issuing" means creating the document and taking it
into the books, not printing it. The groups are the ones Finito's
payment-method list shows. A payment may combine methods; the claim that
covered its goods is the settlement `derivePaymentSettlement` picks.

## Decision

- What counts as **settled**, the documents moment, CZK only and the
  identity a document needs stay as `tax-document/0001` has them. The
  documents switch (`business-identity/0004`) stays the master switch: with
  it off nothing is issued.
- A paid payment belongs to the **method group** of its settling claim's
  transaction kind (`methodGroupOfKind`): `cash` (the cash register),
  `card` (SwitchioPay, a Qerko terminal), `transfer` (IBAN), `bitcoin`
  (Spark, Cashu, a Lightning address, on-chain) and `qerkoPayment`. A card
  corrected to cash stays in `card` (payment/0044), a bank transfer in
  `transfer` (payment/0046).
- The account's **document policy** is kept as changes, one
  `methodPolicyChange` row per group and save (`subject: "document"`, the
  group, `always`, `never` or `ask`, and `effectiveFrom`, when it was
  saved). A save adds rows (one for a group, five for all methods) through
  `saveMethodPolicy`, its one writer; no row is ever updated, so two
  devices' saves never merge into a mix of both.
- **The policy in force when the payment settled decides.** For a payment
  of group G settled at S it is G's change with the greatest
  `effectiveFrom` at or before S, the greater id on a tie
  (`methodPolicyAt`). A group with no such change was **unset** then. A
  change saved later, on this device or synced from another, never
  reaches back to a payment settled before it, so re-saving or changing a
  policy never flips a decided payment, and switching to "always" never
  issues a pile of old documents.
- A payment's document (`documentDecision`):

  | Policy of its group at the settlement | Staff's answer | Document |
  |---|---|---|
  | any | `issue: "yes"` | issued (`tax-document/0028`) |
  | any | `issue: "no"` | none (`declined`) |
  | always | none | issued by itself |
  | never | none | none (`declined`) |
  | ask, unset | none | waits for staff (`undecided`) |

- `derivePaymentDocumentState` decides this right after the payment counts
  as paid since documents are on, before anything a document waits for.
  The issuing job issues only `due`, so nothing for `undecided` or
  `declined`. "Issue here" (`tax-document/0013`) is offered for neither.
- An unset group asks like "ask", and its first answer is followed by "and
  next time?" (`asksNextTime`) while the group has no change at all; the
  choice is saved for that group alone from then on. An explicit "ask" asks
  without that step. The settings show each group's latest change
  (`currentMethodPolicies`).
- EET keeps a policy of its own with the same answers per group, the same
  changes under `subject: "eet"`, read only for a payment that gets a
  document and decided the same way (`eetDecision`). A group without an
  EET change at the settlement asks, without "next time".
- The trigger of `tax-document/0008` also counts the policy changes and
  reads their latest `updatedAt`.

## Alternatives considered

- **One switch for every method.** Card and cash differ in how often a
  guest wants a document, and the merchant asked for groups.
- **An "always" that reaches back to payments settled before it.** It
  would issue documents nobody asked for at the moment they were paid.
- **One JSON column per policy holding each group's current entry.** It was
  read and written whole, so an offline device's save brought back another
  group's old policy, and every decision was recomputed from the current
  entry: re-saving "always" or switching to "ask" flipped payments already
  decided, and EET may have reported them.
- **"Always" as the default.** The product owner chose "ask" (2026-12-16).

## Consequences

- An account that had documents on before this asks for every payment
  until its groups are set, since it has no policy changes.
- A payment settled while its group was unset stays undecided after the
  group is set, until staff answers.
- A payment nobody answers stays undecided without a deadline; the closing
  holds it back (`closing/0011`). Finito's payment history marks it and
  filters to such payments, and the issuing job raises their count as the
  `documentsUndecided` notification (notification/0001) until none is left.
- Two devices saving at once both keep their changes; for one group the
  later `effectiveFrom` is the current policy. A device whose clock runs
  behind dates its change earlier, which still only governs payments
  settled after that date.
- Payky devices show no question; their payments wait for an answer on a
  Finito device.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a payment without money is not paid`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a canceled payment is not paid, with money or without`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > a canceled payment staff confirmed paid is settled when it was confirmed`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > money below the goods brings less than the payment asked`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > the claim that first covers the goods settles the payment`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > the tip is taken off the money once`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > derivePaymentSettlement > one transaction claimed twice counts once`
- `packages/core/src/modules/tax-document/tax-document-settlement-utils.test.ts > moneyOutsideDocuments > sums the money no document covers, whenever it was claimed`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > a settled payment's document is due from the device that recorded its settlement`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > there is none while documents are off, before they were on, in another currency and without money`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState > money below the goods since documents are on says the payment brought less`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentsView > says how much money arrived after the document`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > draftDocument for a non-payer > is a receipt with no rate, no recap and no DIČ`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: who issues > issues a document at once for cash on the till, with the till's series number`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none for a payment settled before the documents moment`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none while documents are switched off, and keeps what was issued`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues none while the account is in EUR`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > waits while another device's edit left the IČO empty, and issues once it is back`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: where documents are issued > issues once staff confirms a canceled payment that money arrived for`
- `packages/core/src/demo-data/demo-data-generator.test.ts > generateDemoData > leaves documents switched off and issues none`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > a payment of an unset group is undecided and asks next time, and an explicit ask asks without it`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > never declines and staff's yes issues anyway, owned by the device that answered; staff's no declines under always`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > the policy in force at the settlement decides: one set after it takes no payment settled before it, and a later change does not reach back`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > derivePaymentDocumentState: the group's policy > the claim that settles the payment decides its group`
- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > documentDecision > staff's answer wins over the policy, and an unset or asking group waits for one`
- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > documentDecision > the policy in force when the payment settled decides, whatever was saved after`
- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > documentDecision > asks next time only while the group has no policy at all`
- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > eetDecision > a missing EET policy reports, and staff's answer or the group's policy at the settlement decides`
- `packages/core/src/modules/method-policy/method-policy-actions.test.ts > saveMethodPolicy > adds a change per group from now and never rewrites an earlier one`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a payment of an unset group gets none by itself, and the device that answers yes writes its document at once with the answer`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a group set to always issues its next payment by itself, and none for a payment settled before it`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: its trigger > moves when the document policy changes`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: documents > reports a payment by the policies in force at its settlement, whatever is saved before its sale is created`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > the job raises the count of undecided payments as a notification and clears it once each is answered, which a policy saved after their settlement does not do`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > the documents overview > marks a payment whose document waits on staff's answer as undecided until it is answered`
