# 0018 Production reporting starts on a day the merchant can move earlier

Status: superseded by eet/0027
Date: 2026-12-10

## Context

EET 2.0's production endpoint opens on 1 January 2027. Until then it resets
every connection during the TLS handshake. In its answer of 10 December
2026, the GFŘ confirmed that production, including the verification mode,
opens only on that day, and said it would announce on eet.gov.cz if it
opened sooner. The production access document (v1.2) also gives 1 January
2027 as the earliest sale date production accepts.

A merchant who switches EET on in December would therefore queue sales that
production cannot take: every attempt fails, and once production opens it
would most likely refuse them for their date. The verification at the end
of the setup fails too, and that reads as a fault in the merchant's own
configuration.

## Decision

`eetSettings.productionFrom` holds the day reporting to production starts,
read as midnight in Prague (`getEetProductionStartsAt`). Empty, it is
1 January 2027 (`EET_DEFAULT_PRODUCTION_FROM`). A production sale settled
before that moment is recorded with the reason `beforeProductionStart` and
is never sent. Its status shows that it was made before EET started, not as
an error. The playground is not affected.

The merchant can move the day earlier under the advanced EET settings, in
case EET opens sooner. A failed verification before that day shows when
production opens instead of the failure. A successful one shows as it
always does.

## Alternatives considered

Keeping such sales queued until production opens. Production most likely
refuses sales dated before 1 January 2027, and the law does not require
them to be reported.

Hiding the production endpoint until 1 January 2027. That would rule out
verifying the connection on the day EET opens, if it opens sooner.

## Consequences

Sales made before the chosen day are never reported, even if the day is
later moved earlier. Moving it earlier while production is still closed
only causes failed attempts in the EET log, which retries absorb
(eet/0002, eet/0003).

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > leaves out a production sale made before EET 2.0 opens`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > reports from an earlier day the merchant chose`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetUnsupportedReason > sends to the playground whatever the day`
- `packages/core/src/modules/eet/eet-utils.test.ts > getEetProductionStartsAt > starts at midnight in Prague, summer time included`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > leaves a production sale made before reporting starts unsent`
- `packages/core/src/background-jobs/jobs/eet-reporting-job.test.ts > eet reporting job: sale records > reports a production sale from the day the merchant chose`
