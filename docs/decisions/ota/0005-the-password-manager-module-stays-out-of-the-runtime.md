# 0005 The password manager module stays out of the runtime

Status: superseded by ota/0006
Date: 2026-12-31

## Context

The runtime of over-the-air updates is the fingerprint of the native side
(ota/0001), so a new native module cuts off every APK built before it.
v26.12.1 is the first release that takes updates, and the only native change
since is `modules/finito-password-manager` (account/0015). The app works
without that module: `password-manager.ts` asks for it as an optional one,
and an APK that lacks it offers the backup on paper only.

## Decision

`fingerprint.config.cjs` leaves `finito-password-manager` out of the
fingerprint, both its Android sources and its entry in the list of autolinked
modules. The runtime of an APK with the module is therefore v26.12.1's
(`eb17222b95374be3fc9509ef9e58aff2c2204053`), and one update or rollback
reaches both.

This holds for this module only, and only while it does not change. The
exception is removed with the next change that makes a new runtime anyway, or
before the module is changed. Any other native change is a new runtime, as
ota/0001 says.

## Alternatives considered

- A release with the module and updates for v26.12.1 from a branch without
  it: every update and rollback would have to be published twice, from two
  checkouts, until the last phone leaves v26.12.1.
- Holding the module back until a later release: the same single runtime, but
  Android would have no password manager until then.
- Leaving every optional module out: nothing would then tell an update that
  needs a module from one that does not.

## Consequences

The fingerprint no longer says whether an APK has the module, so the
JavaScript must keep working without it. An update could also meet an APK
with another version of the module, so a test fails when the module changes
while it is left out.

## Enforced by

- `apps/native-app/src/core/ota-config.test.ts > the runtime leaves out the password manager module and no other`
- `apps/native-app/src/core/ota-config.test.ts > the module left out of the runtime does not change`
- `apps/native-app/src/platform/password-manager.test.ts > offers no password manager in an APK built before the module`
