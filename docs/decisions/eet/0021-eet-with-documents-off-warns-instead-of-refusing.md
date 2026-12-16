# 0021 EET with documents off warns instead of refusing

Status: accepted
Date: 2026-12-16

## Context

EET reports only payments that get a document (`eet/0019`), so EET on with
documents off reports nothing, and a group whose payments never get a
document by themselves is reported only when one is issued by hand. Some
such combinations would not be lawful in operation, but they are needed
while testing, for example a card terminal in debug mode. The product
owner decided on 2026-12-16 that the app warns and never refuses.

## Decision

- `enableEet` and the EET policy do not depend on the documents switch or
  the document policy: EET can be switched on with documents off.
- `eetPolicyWarnings` names what the EET settings and the Receipts screen
  warn of:
  - `documentsOff` while EET is on and documents are off;
  - `documentNever` for each group whose document policy is "never" and
    whose EET policy is not "never".
- Documents on "ask" with EET on raise no warning.

## Alternatives considered

- **Refusing EET while documents are off.** It would block testing and a
  terminal in debug mode, and the law, not the app, decides what is lawful.

## Consequences

- A merchant who ignores the warning reports nothing to EET.

## Enforced by

- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > turns reporting on while documents are off, which only warns`
- `packages/core/src/modules/eet/eet-utils.test.ts > eetPolicyWarnings > warns that EET reports nothing while documents are off`
- `packages/core/src/modules/eet/eet-utils.test.ts > eetPolicyWarnings > warns of a group without documents whose EET policy would report it`
- `packages/core/src/modules/eet/eet-utils.test.ts > eetPolicyWarnings > raises nothing for documents asked with EET on`
