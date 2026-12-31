# 0010 Production takes commits of main or a hotfix without checking them again

Status: accepted
Date: 2026-12-31

## Context

ota/0007 let production take only a commit on which `bun run check` passes,
and ran the check while publishing. Commits reach `main` through pull
requests, whose CI has run it already. Running it again held production up
for 6 to 10 minutes, and publishing a commit that fails is the choice of whoever
approves it.

## Decision

Production takes a commit of `main` or a `hotfix/*` branch, and neither the
workflow nor `bun run ota` runs `bun run check` on it. The rest of ota/0007
stays:

- `bun run ota publish production` refuses an unclean tree and a commit that
  is on neither `origin/main` nor an `origin/hotfix/*` branch.
- Publishing refuses a shell with an `EXPO_PUBLIC_*` or `PAYKY_APP_VERSION`
  set. The release workflow sets neither: production values are defaults in
  the repository, shared by the APK and its updates.
- Edge takes any commit. A rollback ships no code and has to work in a hurry,
  so it is not held up either.

## Alternatives considered

- Keeping the check: it repeats what the pull request ran, where a failure is
  found sooner.
- Dropping the branch rule too: it costs nothing and catches a wrong branch
  given by mistake, which nothing else would.

## Consequences

Nothing checks the combination of two pull requests that passed apart, nor a
hotfix pushed without a pull request. Trying the update on edge is what is
left to catch it. Requiring pull requests to be up to date with `main` before
merging would close the first gap where it arises.

## Enforced by

- `apps/native-app/src/core/ota-script.test.ts > production takes a commit of main or a hotfix branch`
- `apps/native-app/src/core/ota-script.test.ts > production refuses a commit that is not pushed`
- `apps/native-app/src/core/ota-script.test.ts > production refuses uncommitted changes`
- `apps/native-app/src/core/ota-script.test.ts > edge and a rollback need no pushed commit`
- `apps/native-app/src/core/ota-script.test.ts > refuses a shell that sets $name`
- `apps/native-app/src/core/ota-script.test.ts > the release build sets no variable an update would lack`
- `apps/native-app/src/core/ota-workflow.test.ts > the workflow runs from main and production takes only main or a hotfix`
