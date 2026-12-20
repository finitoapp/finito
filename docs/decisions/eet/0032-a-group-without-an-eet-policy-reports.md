# 0032 A group without an EET policy reports, as if it were "always"

Status: accepted
Date: 2026-12-20

## Context

Under tax-document/0027 a method group without an EET policy asked like
"ask", and settings/0012 showed it as "Ask (not chosen yet)". EET covers
every payment taken face to face, so a merchant who turns EET on wants
every group reported: cash, card, a bitcoin payment and a bank transfer
made at the counter alike (a transfer paying an invoice would not be, but
Finito takes none). Asking left a merchant who had not opened the policy
with a question after every payment, and Payky, which shows none, reported
nothing until a Finito device answered.

## Decision

Everything tax-document/0027, settings/0012 and eet/0019 decided holds,
but a group without an EET policy change at a payment's settlement reports
that payment, as "always" would (`unsetMethodPolicy.eet`, read by
`eetDecision`), and the EET page shows such a group as "Always". The
document policy keeps asking while unset, with "and next time?".

Nothing is written: the default is how the absence of a policy is read, so
a merchant's own "ask" or "never" still decides from when it is saved, and
staff's answer still wins over either.

## Alternatives considered

Saving "always" for the unset groups when EET is switched on: it would
keep the absence reading "ask" for accounts that turned EET on earlier,
but no stable release has shipped one, and the read default needs no
write, no composed Task and no gap between setup and the switch where the
page reads "Ask".

## Consequences

- A payment that got a document while its group had no EET policy and is
  still waiting for staff's EET answer is reported once this ships, past
  the deadline when it settled more than 48 hours earlier (eet/0003).
- A Payky-only account with EET on reports its documented payments without
  a Finito device.

## Enforced by

- `packages/core/src/modules/tax-document/tax-document-decision-utils.test.ts > eetDecision > a missing EET policy reports, and staff's answer or the group's policy at the settlement decides`
- `packages/core/src/modules/method-policy/method-policy-utils.test.ts > currentMethodPolicies > shows a group without an EET policy as always, and leaves a document one unset (eet/0032)`
- `apps/native-app/src/features/shared/document-question.test.ts > documentQuestionOf > a missing EET policy asks nothing about EET, as it reports (eet/0032)`
