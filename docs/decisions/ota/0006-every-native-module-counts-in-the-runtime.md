# 0006 Every native module counts in the runtime

Status: accepted
Date: 2026-12-31

## Context

ota/0005 left `finito-password-manager` out of the runtime, so that updates
kept reaching v26.12.1, built before the module, together with the APKs that
have it. That was to last until the next native change, which makes a new
runtime anyway and cuts those APKs off regardless.

## Decision

`fingerprint.config.cjs` leaves out no native module. The runtime is the
fingerprint of the whole native side again, as ota/0001 describes it, and
`finito-password-manager` may change like any other module.

## Alternatives considered

- Keeping the exception: it gains nothing once another native change has made
  a new runtime, while an update could still call into an APK holding another
  version of the module.

## Consequences

This is a new runtime by itself. APKs released before it take no update
published from a commit that has it; a fix for them is published from the
last commit before it, and so is their rollback.

## Enforced by

- `apps/native-app/src/core/ota-config.test.ts > the runtime leaves out no native module`
