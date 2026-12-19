# 0012 The document and EET policies are set in Receipts and EET, and the app warns instead of refusing

Status: superseded by settings/0013
Date: 2026-12-16

## Context

A payment gets a document by its payment-method group's policy, always,
never or asked (`tax-document/0027`), and EET reports it by its group's EET
policy (`eet/0019`). Both policies need a place in Finito's settings, and an
account that switches EET on through its setup wizard (`eet/0014`) has to
choose its EET policy there, beside the certificate and the establishment.
Some combinations of documents and EET report nothing, which the app warns
of without refusing (`eet/0021`). The product owner chose the mockups of
2026-12-16.

## Decision

- **Receipts** shows "Issue a document" wherever it shows the documents
  (documents offered), on or off: one row for all methods with Always / Ask
  / Never, and behind "Set per payment method" a row per group (cash, card,
  transfer, bitcoin, Qerko payment). A group without a policy reads "Ask
  (not chosen yet)"; while the groups differ, the all-methods row selects
  nothing and reads "Varies by method". A pick is saved at once with
  `saveMethodPolicy`, under the `settings` permission Receipts already
  needs; it applies to payments settled from then on (`tax-document/0027`). Receipts no longer says that every payment gets a document.
- **EET** shows "Report to EET" with the same rows, saved the same way. An
  account without EET policy changes (EET enabled before the policies)
  reads "Ask (not chosen yet)" on every group.
- **The EET setup wizard** asks for the EET policy of all groups at once
  (`saveMethodPolicy({ subject: "eet", group: "all" })`) as its step 5 of 6, before the final
  check that turns reporting on, and opens there when it resumes at its
  last stop. Groups already set apart keep their policies unless one is
  picked.
- **Warnings, never refusals** (`eet/0021`): while EET is on and documents
  are off, EET and Receipts show a warning, EET's with a way to the
  documents switch in Receipts, and the wizard's policy step suggests
  switching documents on first without holding the merchant back. On EET,
  a group whose document policy is "never" while its EET policy is not
  is disabled, with "these payments get no document by themselves, so EET
  reports only those issued by hand" and a way to Receipts.
- The "next time" step after a first answer for an unset group belongs to
  the paid screen (`tax-document/0027`), not to these settings.

## Alternatives considered

- **Only per-group rows.** Five rows for one choice most accounts make once;
  the all-methods row covers that, and the groups stay one tap away.
- **Disabling EET while documents are off.** Rejected in `eet/0021`.

## Consequences

- Picking a policy for all methods replaces every group's own choice from
  then on.
- A disabled EET row keeps its stored policy; it applies again once the
  group's document policy is no longer "never".

## Enforced by

- `apps/native-app/src/features/shared/method-policy-view.test.ts > methodPolicyView > no policy leaves every group unset, and all methods unset`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > methodPolicyView > one policy for every group shows on all methods`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > methodPolicyView > groups that differ, or one set among unset ones, are mixed`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > eetWarningView > maps the warnings to the alert and the disabled group rows`
- `packages/core/src/modules/method-policy/method-policy-actions.test.ts > saveMethodPolicy > adds a change per group from now and never rewrites an earlier one`
