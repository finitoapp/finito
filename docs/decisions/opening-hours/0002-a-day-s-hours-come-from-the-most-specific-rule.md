# 0002 A day's hours come from the most specific rule

Status: accepted
Date: 2026-11-30

## Context

Four rules can say what a business's hours are on a day: the base week, a
season, a public holiday (opening-hours/0003) and an exception. They
overlap by design: a summer season covers the base week, a leave from 1 to
14 August covers a season, and a merchant on that leave may still open on
the morning of 7 August. Rows sync from several devices, so overlaps the
screen would have refused can still arrive. Every device, and later the
business site, has to resolve a day the same way, whatever order the rows
arrive in.

finito-backup wrote its priority only as a comment (exception, then holiday
policy, then regular slot), with no evaluator.

## Decision

`openingHoursOn(date, hours)` (`opening-hours-utils.ts`) gives a day's
intervals and the rule they came from, the first that applies:

1. an **exception** whose range covers the date;
2. else **closed**, on a public holiday of `publicHolidaysCountry`;
3. else a **season** whose range covers the date, its week's day;
4. else the **base week**'s day.

An exception beats a holiday, so a business open on 28 October says so with
an exception. Among several covering exceptions, or several covering
seasons, the shortest range wins; a tie goes to the later start, then to the
greater id. Ranges include both ends. The weekday is the calendar date's own
(`getISODay`), so no time zone is involved.

- **An interval** is `{ opens, closes }` (schema.org's words), opening
  before it closes. A day's intervals are sorted by `opens` and do not
  overlap, though one may close when the next opens; `[]` means closed. The
  schema refuses an unsorted day rather than sorting it, and the form sorts
  a day before it parses it.
- **Times** are `HH:MM` from `00:00` to `23:59` (`TimeOfDaySchema`), and
  `24:00` as a closing time only (`ClosingTimeSchema`). The editor stores a
  closing `00:00` as `24:00`.
- **Nothing runs past midnight** in this version: a bar open until 2:00
  cannot say so.
- **Seasons are fixed date ranges** (`2027-06-01` to `2027-08-31`), not
  repeated every year.
- `decodeOpeningHours` reads the closed week while no row exists, and skips
  a season or an exception whose JSON does not decode, as one written by a
  newer version could.

## Alternatives considered

- **Validity dates on each slot**, as finito-backup had: a season becomes
  the same dates repeated on every slot, and nothing says which slot wins.
- **Refusing overlaps between exceptions**: two devices could still sync
  overlapping ones, and "leave 1–14 August, open on 7 August" is a case
  merchants want.
- **The latest write wins between overlapping rules**: the answer would
  depend on edit times no merchant sees, and a later edit to a long leave
  would silently override the shorter exception inside it.

## Consequences

- Any set of rows resolves, so a synced state never needs repair.
- Intervals past midnight need a change to the interval schema and to the
  resolver, which must then read the day before.
- A season wanted every summer is added again each year.

## Enforced by

- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes the base week's day when no other rule covers the date`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes a covering season's day over the base week`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > closes on a public holiday of the chosen country, over a season`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > treats a public holiday as an ordinary day when no country is chosen`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes a covering exception over a public holiday and a season`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > counts both ends of a range as covered`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes the shortest of several covering exceptions`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes the shortest of several covering seasons`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > breaks a tie in length by the later start`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > breaks a tie in range by the greater id, whatever the rows' order`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > decodeOpeningHours > gives the closed week and no holiday country while no row exists`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > decodeOpeningHours > decodes the rows' JSON and skips a row whose JSON does not decode`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening interval > accepts %s–%s`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening interval > refuses %s`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening interval > refuses an interval that closes %s its opening`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening intervals of a day > accept no interval, which means closed`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening intervals of a day > accept sorted intervals that touch or leave a gap`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening intervals of a day > refuse overlapping intervals`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening intervals of a day > refuse intervals out of order`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening week > the week codec round-trips a week`
- `packages/core/src/modules/opening-hours/opening-hours-types.test.ts > opening week > the week codec refuses malformed JSON and a missing day`
- `packages/core/src/modules/shared/schema.test.ts > TimeOfDaySchema > accepts %s`
- `packages/core/src/modules/shared/schema.test.ts > TimeOfDaySchema > refuses %s`
- `apps/native-app/src/features/opening-hours/opening-hours-form.test.ts > the opening hours form > a day saves its intervals sorted, and says what is wrong otherwise`
- `apps/native-app/src/features/opening-hours/opening-hours-form.test.ts > the opening hours form > a week saves only when every day is right`

No test drives the editor's closing `00:00` into `24:00`: it sits in
`week-editor.tsx`'s time field, and review keeps it there.
