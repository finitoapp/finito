# 0027 The connection test shows its failure before production opens

Status: accepted
Date: 2026-12-17

## Context

Until production opens (eet/0018), it resets every connection during the
TLS handshake, so a verification there always fails. eet/0018 showed when
production opens in place of any such failure. On the connection test under
the advanced EET settings that note was already showing before the press,
so a press that failed with a reset connection changed nothing on screen
and read as a button that does nothing.

## Decision

Everything in eet/0018 holds, the production start day and the sales made
before it included, except where a failed verification before that day
shows:

- **The EET page's status** shows no failed verification before production
  opens (eet/0026), since it says nothing about the merchant's setup.
- **The connection test** shows what came back on every press, a reset
  connection with its message included, and under a failure the note that
  production opens on that day and the connection is verified then.

## Alternatives considered

Keeping the note in place of the failure and only flashing the button. The
merchant pressing the test wants to see what happened; the note alone does
not say that anything was sent.

## Consequences

A merchant testing before production opens sees a failure, with the reason
under it, rather than nothing.

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > leaves out a production sale made before EET 2.0 opens`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > reports from an earlier day the merchant chose`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > sends to the playground whatever the day`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetProductionStartsAt > starts at midnight in Prague, summer time included`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > leaves a production sale made before reporting starts unsent`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > reports a production sale from the day the merchant chose`

The connection test's display itself is a screen with no unit test: the EET
page's status block (`EetStatusBlock`, eet/0034) says that EET does not
answer whenever a press got no answer, with the day production opens while
it is still ahead.
