# 0005 Opening hours stay under their own shared owner, and reach a site as pushed content

Status: accepted
Date: 2026-11-30

## Context

opening-hours/0001 put the hours under an owner of their own, public from
the first write, so the business site could later read them through its
readonly half. The site now never reads an owner: Finito pushes each
site's content, the account's hours composed in wherever a template asks
for them (business-site/0009, business-site/0010). The owner, its tables
and its one writer still hold, and moving the hours under the app owner
would take a migration of every account's hours.

## Decision

Each account keeps an opening hours owner, a `SharedOwner` that holds its
opening hours and nothing else.

- **The owner.** `deriveOpeningHoursOwner` derives it from the account's
  Evolu owner as Evolu's `deriveShardOwner` does: SLIP-21 over the owner's
  encryption key, label `["openingHours"]`. Every device of the account and
  a restore from the recovery phrase get the same one, and it takes no path
  in the master key's BIP-85 tree, which Linky shares. It syncs through
  `wss://evolu.linky.fit` (`publicOwnerRelayTransports`).
- **The tables** stay as opening-hours/0001 set them: `openingHours` holds
  the base week (`weekJson`) and the holiday country in one row at a
  constant id (`openingHoursId`), `openingHoursSeason` a date range and a
  whole week, `openingHoursException` a date range, its intervals
  (`intervalsJson`, `[]` closed) and a note. A week or a day's intervals is
  one JSON column, last writer wins as a whole.
- **The queries** (`opening-hours-queries.ts`) all filter by `ownerId`, and
  **the one writer** is `opening-hours-actions.ts`, which writes under the
  owner it is handed, never under the app owner.
- **A site gets the rules, pushed.** For a template's `openingHours` field
  Finito sends the week, the holiday country, the seasons and the
  exceptions (`PublicOpeningHours`), and the site resolves each day at
  render time. No readonly half leaves the account's devices.
- **Treated as public.** A season's name and an exception's note can appear
  on a site's page, and the screens say so under the name and the note.

This replaces opening-hours/0001.

## Alternatives considered

- **Moving the hours under the app owner** now that nothing outside reads
  them: private and simpler, but a migration of every account's hours;
  left for later.
- **The site reading the owner's readonly half**, as opening-hours/0001
  planned: the site would download the owner's whole history, deleted
  notes included, and a relay outage would blank its hours.
- **finito-backup's four tables, a row per slot**: opening-hours/0001's
  reasons hold; two devices adding a slot each would leave a state no form
  accepted.

## Consequences

- Earlier and deleted values no longer reach any site; the current rules
  do, wherever a connected site's template asks for them.
- Two devices editing the same week at once keep one of the two edits
  whole, never a mix and never an invalid week.
- The derivation is pinned: a changed label, or an account whose Evolu
  owner changed, would leave the hours under an owner nothing reads.
- Retention and quota on `evolu.linky.fit` are Linky's.

## Enforced by

- `packages/core/src/modules/opening-hours/opening-hours-owner.test.ts > opening hours owner derivation > derives the pinned opening hours owner from the account's Evolu owner`
- `packages/core/src/modules/opening-hours/opening-hours-isolation.test.ts > the opening hours tables are isolated > only opening-hours-actions.ts writes them`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > write every table under the opening hours owner, never the app owner`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > rewrite a season or an exception by its id`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > opening hours actions > delete tombstones a season and an exception`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > a real account syncs its opening hours owner through the site's relay`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > public opening hours > carry the rules through JSON, so the site resolves each day the same`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > loadSiteContent > composes the chosen offer and the account's hours, versioned by their latest change`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic home page > shows the next seven days of hours in Prague, today first and highlighted, with holiday and exception notes`

No test reads the screens' note that a season's name and an exception's
note are public.
