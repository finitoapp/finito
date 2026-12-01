# 0001 Opening hours live under their own shared owner, public from the first write

Status: superseded by opening-hours/0005
Date: 2026-11-30

## Context

A business keeps its opening hours in Finito: a usual week, seasons with
other hours, and exceptions such as a holiday leave. The business site
(business-site/0001) is to show them, and it can read only what an owner's
readonly half reads, every earlier and deleted value included. The app
owner holds the whole account, payments and bills included, so the site can
never be handed its readonly half. The hours are also wanted outside the
site, by the app itself today and by more than one screen later.

finito-backup (PR #58) kept the hours in four normalized tables, one row
per slot with a `sortOrder`. Evolu merges a row column by column, last
writer wins, and devices of one account edit offline.

## Decision

Each account has an opening hours owner, a `SharedOwner` that holds its
opening hours and nothing else, public from the first write.

- **The owner.** `deriveOpeningHoursOwner` derives it from the account's
  Evolu owner as the site owner is derived (business-site/0001): SLIP-21
  over the owner's encryption key, label `["openingHours"]`. Every device of
  the account and a restore from the recovery phrase get the same one, and
  it takes no path in the master key's BIP-85 tree, which Linky shares. It
  syncs through `wss://evolu.linky.fit` (`openingHoursTransports`, over
  `businessSiteRelayUrl`), the relay the site reads from.
- **The tables.** `openingHours` holds the base week (`weekJson`) and the
  holiday country (opening-hours/0003) in one row at a constant id
  (`openingHoursId`), so two devices setting hours up for the first time
  write the same row. `openingHoursSeason` holds a date range and a whole
  week, `openingHoursException` a date range, its intervals
  (`intervalsJson`, `[]` closed) and a note. A week or a day's intervals is
  one JSON column, read and written through `OpeningWeekJson` and
  `OpeningIntervalsJson`.
- **The queries** (`opening-hours-queries.ts`) all filter by `ownerId`: the
  constant id would otherwise meet another owner's row in the same database.
- **The one writer** is `opening-hours-actions.ts`. Each action takes the
  owner and writes under it, never under the app owner; a save rewrites a
  row by its id, and a delete tombstones it.
- **Public.** A season's name, an exception's note and every value ever
  written are readable by whoever holds the readonly half. The screens say
  so under the name and the note.

The readonly half goes nowhere yet: the site does not read the hours in
this version. They are written as public now so it can, later, without a
migration.

## Alternatives considered

- **Under the site owner**: the site's row would grow by the hours, and the
  hours are used outside the site, so they would follow its switch and its
  lifetime.
- **Under the app owner**: private, so the site could never read them.
- **finito-backup's four tables, a row per slot**: two devices each adding a
  Monday slot leave two overlapping rows, a state no form accepted. One JSON
  column per week or day is last writer wins as a whole, so the synced state
  is always one some form validated. A settings row created per device would
  likewise leave two; the base week at a constant id never does.

## Consequences

- Everything under the owner is public forever, including what is later
  edited or deleted. Nothing private may be added to these tables; a new
  column is public the day it is added.
- Two devices editing the same week at once keep one of the two edits whole,
  never a mix and never an invalid week. Acceptable for data edited this
  rarely.
- The derivation is pinned: a changed label, or an account whose Evolu
  owner changed, would leave the hours under an owner nothing reads.
- Retention and quota on `evolu.linky.fit` are Linky's, as for the site.

## Enforced by

- `packages/core/src/modules/opening-hours/opening-hours-owner.test.ts > opening hours owner derivation > derives the pinned opening hours owner from the account's Evolu owner`
- `packages/core/src/modules/opening-hours/opening-hours-isolation.test.ts > the opening hours tables are isolated > only opening-hours-actions.ts writes them`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > write every table under the opening hours owner, never the app owner`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > rewrite a season or an exception by its id`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > delete tombstones a season and an exception`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > a real account syncs its opening hours owner through the site's relay`
