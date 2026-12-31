# 0008 Updates are published from CI after an approval

Status: accepted
Date: 2026-12-31

## Context

ota/0001 kept the signing key on the publisher's machine only, so an update
was built and published there. That ties publishing to one laptop, builds the
update elsewhere than the APK, and leaves no record of who published what.

GitHub already holds the keys that sign the APK and upload it to Google Play,
so it is trusted with releases. An update is more sensitive, as it reaches
every phone without an installation. `main` is not a protected branch and more
than one person can push to it. Linky publishes to the same server from GitHub
Actions, with the export and the signing in separate jobs.

## Decision

The manual workflow `ota.yml` publishes an update to edge or production.
Narrowed by ota/0009: one run offers it to both, each behind an environment of
its own, and production is skipped where it was refused. Narrowed by ota/0010:
neither channel runs `bun run check`.

- It runs from `main` only. Its first job exports the commit without any
  secret. Production keeps the rule of ota/0007: a commit of `main` or
  `hotfix/*` that passes `bun run check`. Edge takes any commit on a branch or
  tag of this repository.
- Production is refused when the commit's runtime is not the latest release's.
  Edge only warns, as it may precede the release with its runtime (ota/0001).
- The signing job belongs to the environment `ota`, limited to `main` and to
  required reviewers. Only it can read the signing key and the server's token.
- That job runs `.github/ota/publish.ts` of `main` and a pinned eoas, never
  the exported commit or the app's dependencies. It signs only a manifest with
  the exported files, runtime, config and channel.

Both channels need the approval: the app trusts one certificate, so the key
for edge is the key for production.

The key also stays on the publisher's machine. `bun run ota` remains for a
rollback, for APKs older than the latest release, and for when GitHub is down.

## Alternatives considered

- Publishing edge on every push to `main`, as Linky's nightly does: the key
  would have to be readable without an approval.
- `eoas publish` in one job: Expo's config and Metro would run the app's code
  and its dependencies beside the key.
- Building in CI and signing on the laptop: eoas publishes in one step, and
  publishing would stay tied to the laptop.
- A repository secret: any workflow on any branch could read it.

## Consequences

Who controls an approver's GitHub account can publish an update. The approval
is worth only what the reviewer looks at: the run's summary names the commit
and its runtime, and a change to the workflow or `.github/ota/` is a change to
what holds the key.

## Enforced by

- `apps/native-app/src/core/ota-workflow.test.ts > the job that runs the app's code holds no secret`
- `apps/native-app/src/core/ota-workflow.test.ts > the job that signs waits for an approval and runs only pinned code`
- `apps/native-app/src/core/ota-workflow.test.ts > the workflow runs from main and production takes only main or a hotfix`
