# 0009 One run publishes to edge and production, each after its own approval

Status: accepted
Date: 2026-12-31

## Context

Under ota/0008 a run of `ota.yml` published to one channel. An update tried on
edge was exported again for production, by a second run that had to be given
the same commit by hand.

## Decision

A run exports one commit once and offers it to both channels. Edge and
production are separate jobs, each behind an environment of its own,
`ota-edge` and `ota-production`, since GitHub approves an environment, not a
job. Both environments are limited to `main` and to required reviewers, and
hold the same key and token.

- Neither channel waits for the other. Edge can be approved once the export is
  done, production once `bun run check` has passed too. Narrowed by ota/0010:
  there is no check, so both can be approved once the export is done.
- Production is skipped, not failed, for a commit it does not take: one on
  neither `main` nor `hotfix/*`, or with another runtime than the latest
  release's.
- A new run cancels the previous one with the approvals it still waits for.

## Alternatives considered

- Production only after edge: nothing untried could be approved by mistake,
  but an urgent fix would have to go through edge.
- One environment for both: a single approval would publish to both channels.
- Letting old runs wait: approving one later would send phones older code as
  their newest update.

## Consequences

- What was tried on edge is what production gets, byte for byte.
- Starting another run takes away the chance to approve the previous one for
  production; it has to be run again.
- A run published only to edge stays waiting until the next one cancels it.
- A commit with a new runtime needs a second run after its release to reach
  production.

## Enforced by

- `apps/native-app/src/core/ota-workflow.test.ts > edge and production publish one export, each after its own approval`
- `apps/native-app/src/core/ota-workflow.test.ts > the workflow runs from main and production takes only main or a hotfix`
