# 0013 A policy is one choice for all methods, or "by payment method"

Status: accepted
Date: 2026-12-19

## Context

`settings/0012` drew the document and EET policies as a three-way toggle
for all methods with a toggle per group behind "Set per payment method":
eighteen buttons, a list hidden behind a disclosure, and an all-methods row
that read "Varies by method" without saying how. Most accounts choose one
policy for every method; a few set a method apart. The product owner chose
the A4 mockup of 2026-12-19.

## Decision

- **Receipts** shows "Issue a document" wherever it shows the documents
  (documents offered), on or off, and **EET** shows "Report to EET", both
  as four choice cards, in this order: Always, Never and Ask for every payment method,
  each with one line saying what it does, and "By payment method".
- The fourth card is selected while the groups differ, or once the
  merchant picks it, and opens a matrix inside its card: a row per group
  (cash, card, transfer, bitcoin, Qerko payment), a column per policy. Picking it
  saves nothing; the rows start at the policy the groups have.
- Picking Always, Never or Ask saves that policy for all groups
  (`saveMethodPolicy({ group: "all" })`) and closes the matrix. A row saves
  its group's policy. Both are saved at once, under the `settings`
  permission the screens already need, for payments settled from then on
  (`tax-document/0027`).
- With no policy yet "Always" is selected, as is each group's row without
  one: that is what an unset group does (`eet/0032`, `tax-document/0039`).
- The rest of `settings/0012` holds: warnings, never refusals (`eet/0021`),
  on EET a group whose document policy is "never" while its EET policy is
  not has its row disabled with the hint and a way to Receipts, while the
  "next time" step it names is gone (`tax-document/0039`).

## Alternatives considered

- **A matrix with an all-methods row** (A, A3). Compact, but the policies'
  meaning sits in a footnote, and while the groups differ the all-methods
  row has no honest selection.
- **Cards with a separate "set per method" disclosure** (A1). Leaves a
  state where no card is selected while every group has a policy.
- **The matrix as a block of its own under the fourth card.** It read as
  a fifth thing apart from the choice it belongs to. The card is drawn by
  `RadioGroupItemCardPanel`, whose head alone is the radio item, so the
  matrix's radios sit under no other item's press (`ui/radio-group`).

## Consequences

- Picking a policy for all methods replaces every group's own choice from
  then on, as before.
- A disabled EET row keeps its stored policy; it applies again once the
  group's document policy is no longer "never".

## Enforced by

- `apps/native-app/src/features/shared/method-policy-view.test.ts > policyChoice > selects the one policy, per method while groups differ or once picked`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > methodPolicyView > no policy shows always on every group and on all methods`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > methodPolicyView > groups that differ, or one set among unset ones, have no one policy`
- `apps/native-app/src/features/shared/method-policy-view.test.ts > eetWarningView > maps the warnings to the alert and the disabled group rows`
- `packages/core/src/modules/method-policy/method-policy-actions.test.ts > saveMethodPolicy > adds a change per group from now and never rewrites an earlier one`
