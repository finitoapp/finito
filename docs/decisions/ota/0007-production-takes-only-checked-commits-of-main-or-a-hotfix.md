# 0007 Production takes only checked commits of main or a hotfix

Status: superseded by ota/0010
Date: 2026-12-31

## Context

Over-the-air updates are published by hand from the publisher's machine,
where the signing key is (ota/0001), while the APK is built in CI. An update
could therefore differ from the APK in two ways: in the variables the export
inlines, and in the code, since nothing tied the published commit to a
reviewed or tested one. A production update reaches every phone at once.

The release build sets no `EXPO_PUBLIC_*`, so both take their values from the
defaults in `src/core/native-env.ts`. A variable added to the release workflow
alone would be missing from every update.

## Decision

`bun run ota publish production` refuses to publish unless the tree is clean,
the commit is on `origin/main` or an `origin/hotfix/*` branch, and
`bun run check` passes on it. It runs the check itself, because CI checks pull
requests and release tags and leaves no result on a commit of main.

Publishing refuses a shell with an `EXPO_PUBLIC_*` or `PAYKY_APP_VERSION` set.
The release workflow sets neither: production values are defaults in the
repository, shared by the APK and its updates.

Edge takes any commit, so that a change can be tried on a phone before it is
merged. A rollback ships no code and has to work in a hurry, so it is not held
up either.

## Alternatives considered

- Publishing from CI: a clean environment, but the signing key would have to
  be a repository secret, which ota/0001 rejected. Narrowed by
  ota/0008: the key is there, behind an approval.
- Reading the check's result from GitHub: no commit on main has one. Running
  the workflow on every push to main would add a run per merge for the few
  commits that are ever published.

## Consequences

Publishing to production takes a few minutes longer, a hotfix included. The
script guards against mistakes, not against someone who holds the key: they
can call `eoas` directly. Since ota/0008 updates are published from CI, which
holds production to the same rule.

## Enforced by

- `apps/native-app/src/core/ota-script.test.ts > production takes a commit of main or a hotfix branch, checked first`
- `apps/native-app/src/core/ota-script.test.ts > production refuses a commit that is not pushed`
- `apps/native-app/src/core/ota-script.test.ts > production refuses uncommitted changes`
- `apps/native-app/src/core/ota-script.test.ts > production refuses a commit that fails the checks`
- `apps/native-app/src/core/ota-script.test.ts > edge and a rollback need no pushed commit`
- `apps/native-app/src/core/ota-script.test.ts > refuses a shell that sets $name`
- `apps/native-app/src/core/ota-script.test.ts > the release build sets no variable an update would lack`
