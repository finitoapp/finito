# 0039 A group without a document policy issues, as if it were "always"

Status: accepted
Date: 2026-12-30

## Context

Under `tax-document/0027` a method group without a document policy asked
after every payment, and its first answer was followed by "and next time?".
It complicated the Paid screen and the settings with a state of its own
("Ask, not chosen yet"). Documents are off until the merchant switches them
on, so whoever does wants them issued. EET reports only a payment with a
document, so an unanswered question also kept the payment out of EET,
whose own unset policy already reports (`eet/0032`), and Payky, which shows
no question, issued nothing until a Finito device answered.

## Decision

- A group without a document policy change at a payment's settlement gives
  that payment a document, as "always" would. The settings show such a
  group as "Always".
- "And next time?" is gone from the Paid screen.
- "Ask" stays a policy the merchant may choose, with the same question.
- Nothing is written: the default is how the absence of a policy is read.
  The rest of `tax-document/0027` holds.

## Alternatives considered

- **Keeping payments settled before this change undecided**, by a date in
  the code. Only the product owner uses documents so far, so the exception
  would protect nobody.
- **Saving "always" when documents are switched on.** It needs a write and
  leaves accounts that switched them on earlier asking.

## Consequences

- A payment settled while its group was unset, and still without staff's
  answer, is due its document once this ships, and EET its sale when EET
  covers it. That holds even when the group was set to "never" later, as a
  change does not reach back. Only the payment's owner device issues it by
  itself (`tax-document/0013`), and one that lacks a VAT rate, a buyer or a
  named item still waits for it.
- Such a document is issued on the day this ships and supplied on the day of
  the payment, so the accountant's export has it in the month of the update.
- A device that has not synced a group's first "never" or "ask" yet issues
  meanwhile, where it left the payment undecided before.
- The setup wizard says that every payment from then on gets a document
  unless Receipts says otherwise.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > documentDecision > staff's answer wins over the policy, an asking group waits for one and an unset one issues (tax-document/0039)`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: staff answers whether a payment gets one > a payment of an unset group gets its document by itself (tax-document/0039)`
- `packages/core/src/modules/method-policy/method-policy-utils.test.ts > currentMethodPolicies > shows a group without a policy as always (eet/0032, tax-document/0039)`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > commonPolicy > no policy reads as always for all methods`
