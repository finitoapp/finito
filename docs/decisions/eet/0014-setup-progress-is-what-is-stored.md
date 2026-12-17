# 0014 EET setup resumes from what is stored, not from a wizard state

Status: superseded by eet/0025
Date: 2026-12-02

## Context

Setting up EET 2.0 happens mostly outside the app, on the tax
administration's portal MOJE daně: logging in, activating EET, creating an
establishment and generating the cash register certificate. A personal tax
box that was never used takes up to 48 hours, sometimes five working days,
to activate, so a merchant often leaves halfway and comes back days later,
maybe on another device of the account. Finito guides the merchant through
the portal step by step in Settings → EET (docs/plans/eet-onboarding-wizard.md).

## Decision

The wizard keeps no state of its own. The only things it stores are the
settings reporting needs anyway: the establishment number, the certificate
and, at the end, reporting switched on. Where it opens is derived from
them by `deriveEetSetupStep`: without an establishment number at the
beginning, with a number but without the merchant's own valid
certificate at the certificate, with both at the check that turns
reporting on. A test certificate or an expired one counts as none. While
reporting is on, the page shows the overview instead, from which the
wizard opens again to replace the certificate or to go live from the
sandbox. The steps before the number store nothing: they are a guide.

## Alternatives considered

A stored wizard step. It would sync between devices too, but it could
disagree with the settings it describes (a certificate replaced on
another device, a number typed in Payky's settings) and would need a table
of its own for something the settings already say. Keeping the step in
memory only would lose the merchant's place across the days DIS+ takes.

## Consequences

Leaving the setup at any point and coming back, on any device, opens it
where the stored settings leave the merchant. Only the opening question
and the three portal steps before the number are forgotten, and they take
seconds to skip. A merchant who switches reporting off comes back to the
check that turns it on, with the settings already filled in.

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetSetupStep > starts at the beginning until the establishment number is saved`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetSetupStep > resumes at the certificate once the establishment number is saved`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetSetupStep > asks for the merchant's own certificate over a test one or an expired one`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetSetupStep > resumes at the check once both are stored`
