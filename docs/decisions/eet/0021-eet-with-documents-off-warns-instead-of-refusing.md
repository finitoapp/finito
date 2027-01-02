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
- The EET settings and the Receipts screen warn instead:
  - while EET is on and documents are off (`deriveEetOverviewStatus`);
  - of each group whose document policy is "never" and whose EET policy is
    not "never" (`methodGroupsLeftOutOfEet`, `noDocument`).
- Documents on "ask" with EET on raise no warning.

## Alternatives considered

- **Refusing EET while documents are off.** It would block testing and a
  terminal in debug mode, and the law, not the app, decides what is lawful.

## Consequences

- A merchant who ignores the warning reports nothing to EET.

## Enforced by

- `packages/core/src/modules/eet/eet-actions.test.ts > enableEet > turns reporting on while documents are off, which only warns`
- `packages/core/src/modules/eet/eet-overview-utils.test.ts > deriveEetOverviewStatus > says nothing is reported while documents are off, never that all is ready`
- `packages/core/src/modules/eet/eet-utils.test.ts > methodGroupsLeftOutOfEet > names each group EET does not get by itself and why`
- `packages/core/src/modules/eet/eet-utils.test.ts > methodGroupsLeftOutOfEet > leaves out nothing for documents asked with EET on`
