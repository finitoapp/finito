# Document issuing policy (Finito)

Status: implemented on feat/document-issuing-policy, 2026-12-16 (uncommitted). The product owner's answers
from three rounds are folded in; nothing is open.

## Goal

A settled payment no longer gets a document by itself. Per payment-method
group, the merchant chooses whether a payment gets a document **always**,
**never** (never by itself: staff can still issue one by hand) or whether
staff is **asked**. "Issuing" means creating the document and taking it into
the books, not printing it.

EET keeps a policy of its own with the same three answers per group, since a
payment can have a document and still fall outside EET. That policy applies
only to payments that get a document: no document, no EET.

## What exists today

- tax-document/0001: every settled CZK payment from `documentsIssuedFrom`
  gets one document, issued by the issuing job on its owner device
  (tax-document/0003); "Issue here" on another device after two waits
  (tax-document/0013).
- What staff gives for a document is one synced `taxDocumentInput` row per
  payment, a loose JSON object (`TaxDocumentInputSchema`) that keeps keys a
  version does not know; the device that gave it owns the document
  (tax-document/0012).
- `derivePaymentDocumentState` turns a payment's facts into
  `none | broughtNoGoods | waits | broughtLess | due`.
- EET does not read documents at all: a sale is a payment (eet/0001),
  reported by the settling device, any device after 10 minutes (eet/0009).
  Extra money is reported when it arrives (eet/0006, eet/0012). The document
  only prints the sale's POK (`documentEetCode`).
- Closings hold back a sale whose document waits (closing/0004); without
  documents a sale is closed from the payment's lines.
- The settling method is the `account.kind` of the settling claim's
  transaction (the EET queries already read it that way).

## Decisions taken (2026-12-16)

| # | Question | Answer |
|---|---|---|
| 1 | Granularity | Groups, as Finito's payment-method list shows them |
| 2 | "Never" | Never by itself; staff can issue by hand from the payment detail |
| 3 | Unanswered question | Stays open, marked in Activity and raised as a notification, no deadline |
| 4 | EET and documents | EET reports only payments that get a document |
| 5 | EET waits for | The decision to issue, not the issued row (a document waiting for a buyer or a rate must not hold EET back) |
| 6 | The question | One question on the paid screen |
| 7 | Revenue | A payment without a document still counts in revenue and closings |
| 8 | Default | Ask |
| 9 | Who answers | Anyone who can take the payment on the paid screen; later, in the payment detail, behind `confirm` |
| 10 | App | Finito only |
| 11 | Scope | One policy per account |
| A | EET policy | Stays, per group, always / never / ask: a documented payment can be outside EET |
| B | EET with documents off | Allowed, but a warning shows wherever it matters. Documents on "ask" with EET on is fine |
| C | Extra money | No document and no EET report |
| D | A missing policy | `null` means ask, and the first answer is followed by "and next time?", whose answer is saved |
| E | Payky devices on the same account | They show no question; their payments wait until a Finito device answers in the payment detail |
| F | EET's policy | Chosen in the EET setup, beside the certificate; the payment never asks "next time" for EET |
| G | Who saves "next time" | Only someone who may change the receipt settings |
| H | Unlawful combinations | Allowed (testing, a terminal in debug mode); the app warns, never refuses |

## Design

### Method groups

| Group | `account.kind` |
|---|---|
| `cash` | `cashRegister` |
| `card` | `cardSwitchio`, `qerkoTerminal` |
| `transfer` | `iban` |
| `bitcoin` | `spark`, `cashu`, `lightningAddress` |
| `qerkoPayment` | `qerkoPayment` |

A `satisfies Record<AccountKind, MethodGroup>` lookup keeps a new kind from
slipping through. A payment's group is that of its **settling claim** (a
payment may combine methods; the claim that covered the goods decides, as
`derivePaymentSettlement` already picks it).

### The two policies

- One append-only table, `methodPolicyChange` (module
  `packages/core/src/modules/method-policy`): `{ id, subject: "document" |
  "eet", methodGroup, policy: "always" | "never" | "ask", effectiveFrom }`.
  A save inserts one row per group ("all methods" inserts five) through
  `saveMethodPolicy`, its one writer; rows are never updated, so Evolu has
  nothing to merge and an offline device's save cannot bring back another
  group's old policy.
- **The policy in force when the payment settled decides.** For a payment
  of group G settled at S it is the row of (subject, G) with the greatest
  `effectiveFrom` at or before S, the greater id on a tie
  (`methodPolicyAt`). A later save never changes a decided payment.
- No such row is **unset**: a document group asks like "ask", and its
  first answer is followed by "next time" (below) while the group has no
  row at all; for EET it is a plain ask. An explicit "ask" asks without the
  follow-up. The settings and "next time" read each group's latest row
  (`currentMethodPolicies`).
- EET's policy is chosen in the EET setup wizard, as one more step beside the
  certificate and the establishment: Always / Ask / Never for all groups,
  per group afterwards on the EET settings screen. An account that enabled
  EET before this has no EET rows and reads that as a plain "ask" (no
  follow-up); the EET settings screen marks it "not chosen yet".
- The documents switch stays the master switch: with it off nothing is
  issued, as today.
- **No reach-back.** A policy takes only payments settled at or after its
  `effectiveFrom`. A payment settled earlier with no answer stays open for
  a decision by hand, so switching to "always" never issues a pile of old
  documents, and re-saving or changing a policy never flips a payment
  already decided (or already reported to EET).

### Staff's answer

- Both answers are keys of the payment's `taxDocumentInput` row:
  `issue: "yes" | "no"` and `eet: "yes" | "no"`, written with `deviceId` and
  `givenAt` under the lock of tax-document/0004. An EET answer for a
  payment whose document is decided already (policy, an earlier yes, or a
  document it holds) writes only `eet` and its own `eetGivenAt`, keeping
  `deviceId` and `givenAt`, so it never takes the document over. Every existing guarantee
  carries over: older versions keep the keys, the answering device owns the
  document, and when the answer was the last thing missing the document is
  written in the same batch.
- One row, not a separate EET input table: the EET answer means nothing
  without the document answer, and one batch keeps them together.
  tax-document's actions write the row; EET's queries read it.
- "No" can later become "yes" (behind `confirm`). A "yes" is final once the
  document exists (frozen, tax-document/0006) or the sale is sent.

### The question

The paid screen (`features/payment-wait/paid-document.tsx`) asks once, with
the buttons the two policies leave open:

| Document | EET | Buttons |
|---|---|---|
| ask | ask | Without document · Document · Document + EET |
| ask | always | Without document · Document and EET |
| ask | never | Without document · Document |
| always | ask | Without EET · Report to EET |
| never | any | no question (a document by hand asks EET then, if EET asks) |
| always | always / never | no question |

It never holds checkout back (eet/0002). The payment detail offers the same
buttons behind `confirm` while the payment is undecided, and "Issue a
document" (plus the EET choice when EET asks) on a declined one.

### "Next time" for an unset document group

When the answered group's document policy was unset, a second step follows
on the same sheet: "Next time for card payments:" Ask again / Always /
Never. EET never asks this here (its policy comes from the EET setup). The
choice is saved to that group only, in force from now, so each group asks
this at most once.
"Ask again" saves an explicit "ask", so the follow-up stops too.

Saving it changes settings, so it shows only to someone who may change the
receipt settings; otherwise the group stays unset and the next payment asks
again. Leaving the step without a choice also keeps it unset.

### The document state

`derivePaymentDocumentState` gains two states, checked right after a payment
counts as paid since documents are on, before any wait:

- `undecided`: the document policy asks (or is unset) and the input has no
  `issue`.
- `declined`: the policy in force at the settlement is "never" and the
  input has no `issue: "yes"`, or the input says `issue: "no"`.

Everything after that (items, rates, buyer, `due`) is unchanged. The issuing
job issues only `due`, so it issues nothing for `undecided` or `declined`.
The tax-document trigger also watches `methodPolicyChange` (count and
latest `updatedAt`).

### EET

- A payment's sale is created once **both** hold: the payment gets a
  document (it holds a standing document, or "always" in force at its
  settlement, or `issue: "yes"`), and the EET decision is to report
  ("always" in force at its settlement, or `eet: "yes"`). The issued document is not
  awaited. EET "ask" with no `eet` answer waits, like an undecided document.
- The decision functions live in a pure tax-document module
  (`tax-document-decision-utils.ts`) that EET imports; tax-document imports
  nothing from EET, so no cycle.
- `eetPaymentsToReportQuery` stays the SQL candidate set, with whether each
  payment holds a standing document; the job filters the candidates by the
  decision. `eetCreationTriggerQuery` also watches `taxDocumentInput` and
  `methodPolicyChange` (eet/0013's consequence).
- The 10-minute takeover (eet/0009) counts from the latest of the
  settlement, the issue answer's `givenAt` and an EET answer's own
  `eetGivenAt`.
- The app asks EET only for a payment the job counts: its first claim came
  while EET was on (`eetCoversPayment`).
- A document issued by hand long after its settlement is reported then, if
  EET reports it, with its settlement's date.
- **Extra money** gets no sale any more (supersedes eet/0006 and eet/0012).
  Sales already sent stay; their refunds are still reversed up to what was
  reported (eet/0011).
- Refunds otherwise unchanged: a payment never reported is never reversed,
  and a corrective document follows its original.

### EET with documents off

EET stays switchable with documents off, and then reports nothing. The app
never refuses a combination the law would not allow (a card payment without
a document, a terminal in debug mode while testing): it warns. A warning
shows:

- on the EET settings screen and the Receipts screen, while EET is on and
  documents are off;
- in the EET column of a group whose document policy is "never" and whose
  EET policy is not: "Card payments get no document by themselves, so EET
  reports only those issued by hand".

Documents on "ask" with EET on raise no warning. The EET setup wizard
suggests switching documents on first and asks for the EET policy.

### Closings

- `undecided` (the document still asked): held back with a new reason
  `documentUndecided`, like `documentWaits` (closing/0004). Closings carry
  no EET data, so an unanswered EET question holds no sale back.
- `declined`: closed from the payment's lines, as a sale on an account
  without documents is today, so it counts in revenue and the cash count.
- Extra money is unchanged in closings (closing/0010); only its EET sale
  goes away.

### UI (Finito)

- **Settings → Receipts:** "Issue a document" with Ask / Always / Never per
  group (one row "All methods" plus "Set per payment method"). An unset
  group reads "Ask (not chosen yet)".
- **Settings → EET:** the same per-group control for "Report to EET", rows
  disabled with the warning above where the document policy is "never".
- **Paid screen, payment detail:** as in "The question".
- **Activity:** undecided payments are marked in the payment history (beside
  `documentMarksAt`'s marks), with a filter for them.
- **Notifications:** a new `documentsUndecided` notification from the
  issuing job (`NotificationsDep`, in memory), with a renderer in both apps
  (the `satisfies Record<JobNotificationType, ...>` check requires Payky's
  too), opening the filtered Activity.

### Decision records

Numbers are the next free ones at implementation time.

- `tax-document/NNNN` A payment gets a document by its group's policy:
  always, never or asked; unset asks and offers "next time". Supersedes
  tax-document/0001 (its "settled" rule restated by reference).
- `tax-document/NNNN` Staff's answers are the `issue` and `eet` keys of the
  input row, and the answering device owns the document. Narrows
  tax-document/0003, 0012.
- `eet/NNNN` EET reports a payment that gets a document and that its group's
  EET policy reports. Supersedes eet/0001; narrows eet/0009 (takeover from
  the answer).
- `eet/NNNN` Extra money is not reported. Supersedes eet/0006, eet/0012.
- `eet/NNNN` EET with documents off warns instead of refusing.
- `closing/NNNN` An undecided sale is held back, a declined one is closed
  from its lines. Extends closing/0004.
- `settings/NNNN` Where the policies are set (Receipts, the EET wizard and
  screen), and the "next time" step for documents.

### Tests that hold it

- `tax-document-utils.test.ts`: the policy per group, unset = ask,
  `undecided`, `declined`, an answer overriding "never", the policy in
  force at the settlement deciding whatever is saved later.
- `tax-document-actions.test.ts`: answering writes `issue`/`eet` and the
  document in one batch; the answering device owns it, unless the document
  was decided already and only EET is answered; "next time" saves one
  group from now.
- `eet-reporting-job.test.ts`: no sale for undecided/declined documents; no
  sale for EET "never" or an unanswered EET "ask"; a sale on "yes" while the
  document still waits for a buyer; no sale for extra money; takeover counted
  from the answer.
- `closing-utils.test.ts`: undecided held back, declined closed from lines.
- Maestro / e2e: each row of the question table, the "next time" step with
  and without the settings permission, the EET wizard's policy step.
