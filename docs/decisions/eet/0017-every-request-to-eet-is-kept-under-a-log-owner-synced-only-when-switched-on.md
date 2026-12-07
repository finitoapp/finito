# 0017 Every request to EET is kept under a log owner synced only when switched on

Status: accepted
Date: 2026-12-07

## Context

A merchant in a dispute with the tax office has to show what the till sent
to EET and what came back: the signed request, byte for byte, the answer,
and when. A sale and a reversal keep only the last attempt's outcome and,
once confirmed, the FIK (eet/0008); the client already reads the raw request
and response of every attempt (`eet-client.ts`), and everything but the
settings' test card threw them away.

A request is about 3.5 kB and its answer as much with the official test
certificate, about 9 kB together with a merchant's own. Evolu keeps every
value a column ever held, on every device and, encrypted, on every relay of
the account, so whatever lands under the app owner syncs everywhere, always,
and is never gone. The reservation owner (reservation/0001) showed how to
keep a table under a private `ShardOwner` of its own, which syncs on its own
terms.

## Decision

Every request to EET becomes one row of `eetAttempt`, under the account's
EET log owner, and nowhere else.

- **One row per request.** A sale's and a reversal's every delivery, and the
  settings' test messages (`verification`, `testSale`), each with what was
  sent (`celk_trzba` as sent, the receipt's fields, the first-sending mark),
  the device that sent it, when it left and when it ended, the outcome, the
  error, the FIK, and the request and the response exactly as they went,
  never reformatted. An attempt that fails before anything is sent (a
  signer error, a refused receipt, a build without production) is a row
  without XML.
- **Kept before it leaves.** The client hands over the signed request before
  sending it, and the row is written then; the outcome and the response
  follow once the attempt ends. A row with no outcome is a request whose
  answer never came because the app stopped: its request is still there.
- **The owner.** `deriveEetLogOwner` is Evolu's `deriveShardOwner` over the
  app owner, path `["eet-log"]`, pinned forever. Every write derives it from
  the app owner the run carries; `eet-attempt-actions.ts` is the one writer
  and every query in `eet-attempt-queries.ts` names the owner it reads.
- **Synced only when switched on.** `eetSettings.logSyncEnabled`, one switch
  for the whole account; `null`, as every row written before it has, is off.
  Off, a device keeps what it sent and nothing more; on, the owner syncs
  through the account's own backends as the reservation owner does.
  Switched off, the sync stops at once, not at the next start as the other
  shared owners' does, since a terminal runs for days; what already synced
  stays on the relay and the other devices.
- **Never in the way.** Keeping the log never blocks or changes a delivery
  (eet/0002): a write that fails is reported to the console and the attempt
  goes on as before.

## Alternatives considered

- **Under the app owner**: no owner to derive, but some 9 kB per request
  would sync to every device of every account for good, wanted or not, and
  could never be dropped apart from the account's whole history.
- **One owner per month, older months fetched on demand**: a device would
  sync only recent months, but the screens would need an owner per period
  and a way to fetch one; more than a first version needs.
- **Kept on the device only, never synced**: the request a lost or reset
  till sent would be lost with it, which is exactly when a dispute needs it.

## Consequences

- About 9 kB per request with a real certificate: a busy café sending some
  150 requests a day keeps roughly 0.5 GB a year, on every device of the
  account once synced, and nothing deletes it yet: there is no retention
  or deletion.
- Turning sync on uploads what each device has kept so far, and brings
  down what the others have.
- Payky writes the log too, since the writer is core, but only Finito has
  its screens and its switch; Payky never syncs the owner, so its rows stay
  on the device that sent them.
- The derivation is pinned: a changed path would leave every account's log
  under an owner nothing reads.
- The request's row is written while the request's timeout runs. Each log
  write is waited for at most 1 s (`EET_LOG_WRITE_TIMEOUT_MS`), as Evolu never
  completes a write its worker failed; past that the attempt goes on and the
  row may be missing or incomplete.

## Enforced by

- `packages/core/src/modules/eet/eet-log-owner.test.ts > EET log owner derivation > derives the pinned private log owner from the account's Evolu owner`
- `packages/core/src/modules/eet/eet-log-owner.test.ts > EET log owner derivation > is none of the account's other owners`
- `packages/core/src/modules/eet/eet-attempt-isolation.test.ts > the EET log table is isolated > only eet-attempt-actions.ts writes it`
- `packages/core/src/modules/eet/eet-attempt-isolation.test.ts > the EET log table is isolated > every write names an owner`
- `packages/core/src/modules/eet/eet-attempt-isolation.test.ts > the EET log table is isolated > every query filters by the owner it is handed`
- `packages/core/src/integrations/eet/eet-client.test.ts > createEetApiDep > hands over the signed request before sending it`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps an accepted sale's request and response under the log owner`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps a reversal with its refund, its payment and the negative amount`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps the request of an attempt EET never answered, without a response`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps an attempt that failed before anything was sent, with no XML`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps the request of an app that closed while it waited, with no outcome`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > a log that cannot be written changes nothing about the delivery`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > a log write that never completes holds the delivery up only briefly`
- `packages/core/src/modules/eet/eet-attempt-actions.test.ts > the EET log > keeps the settings' test messages as verification and test sale`
- `packages/core/src/modules/eet/eet-attempt-queries.test.ts > EET log queries > list a period's requests newest first, without their XML, under the owner they are handed`
- `packages/core/src/modules/eet/eet-actions.test.ts > saveEetLogSyncEnabled > switches the log's sync for the account, off until it is set`
- `packages/core/src/modules/eet/eet-utils.test.ts > isEetLogSyncEnabled > reads $name as $expected`
- `packages/core/src/modules/eet/eet-utils.test.ts > deriveEetAttemptState > reads $name as $expected`
- `packages/core/src/modules/eet/eet-attempt-queries.test.ts > EET log queries > tell a request that left from one that never did, without reading its XML`
- `apps/native-app/src/hooks/use-eet-log-owner-sync.test.ts > the EET log owner's sync > a real account syncs it through its own backends, in the app owner's rooms, until stopped`
- `apps/native-app/src/hooks/use-eet-log-owner-sync.test.ts > the EET log owner's sync > a demo account, or one with every backend off, syncs nothing`
- `apps/native-app/src/core/route-access.test.ts > native route access > keeps the EET request log owner-only, as the EET settings`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the EET log owner syncs only while the account switches the log's sync on, and stops at once when it goes off (eet/0017)`
