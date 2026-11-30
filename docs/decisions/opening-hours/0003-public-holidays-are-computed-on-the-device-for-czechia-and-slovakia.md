# 0003 Public holidays are computed on the device for Czechia and Slovakia

Status: accepted
Date: 2026-11-30

## Context

Most businesses close on public holidays, and typing each one as an
exception every year is the work a merchant expects the app to do. An
account's legal entity is in Czechia or Slovakia (`CountryCode`). Neither
country has regional holidays or holidays moved to a weekday when they fall
on a weekend. Both have changed their days off by law recently: Czechia
added Good Friday in 2016, and Slovakia's consolidation packages of 2023
and 2025 took days off away, one for a single year only.

finito-backup kept a holiday mode, a region and an observed mode in three
columns, and had no calendar behind them.

## Decision

One column, `openingHours.publicHolidaysCountry`, says whose public holidays
the business closes on; `null` means holidays are ordinary days.
`isPublicHoliday(country, date)` (`public-holidays.ts`) answers from a table
per country of fixed `MM-dd` days, each with optional `since` and `until`
years (both inclusive), and of days counted from Easter Sunday, which it
computes (Meeus/Jones/Butcher): Good Friday and Easter Monday.

- **Czechia**: the days of rest of zákon 245/2000 Sb., § 1 and § 2: 1 Jan,
  Good Friday (since 2016, zákon 359/2015 Sb.), Easter Monday, 1 May, 8 May,
  5 Jul, 6 Jul, 28 Sep, 28 Oct, 17 Nov, 24, 25 and 26 Dec. The 2026
  amendment (59/2026 Sb.) added only a significant day, which is no day off.
  Source: https://www.zakonyprolidi.cz/cs/2000-245
- **Slovakia**: the days of rest of zákon 241/1993 Z. z., § 2, as in force
  from 29 October 2026: 1 Jan, 6 Jan, Good Friday, Easter Monday, 1 May,
  8 May, 5 Jul, 29 Aug, 15 Sep, 1 Nov, 24, 25 and 26 Dec. 1 September is a
  day off until 2023 (530/2023 Z. z.), 17 November until 2024 (261/2025
  Z. z., from 1 November 2025), and 8 May and 15 September are none in 2026
  alone (261/2025 Z. z., § 4b). 28 October has been none since 1993.
  Source: https://static.slov-lex.sk/static/SK/ZZ/1993/241/20261029.html

A holiday closes the day unless an exception covers it (opening-hours/0002).
The screen preselects the legal entity's country while no hours are saved
(opening-hours/0004).

## Alternatives considered

- **The `date-holidays` package**: hundreds of kB for two countries, with
  regional and observed rules neither of them has.
- **A holiday mode, a region and an observed mode**, as in finito-backup:
  three columns for choices Czechia and Slovakia do not offer, each a column
  a newer version could write and an older one misread.

## Consequences

- A law that changes a day off is a code change: a new entry with `since`
  or `until`, and a release. Until it ships, the preview, and later the
  site, shows the old day; nothing is charged by it.
- A new country an account can be in fails to compile until it has a table
  (`satisfies Record<CountryCode, …>`).
- The hours carry no holiday names; the preview says only "Public holiday".

## Enforced by

- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Easter Sunday > falls in %i on %s`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Czech public holidays > are these days in 2026`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Czech public holidays > are these days in 2027`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Czech public holidays > have no Good Friday before 2016`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Slovak public holidays > are these days in 2026, without 8 May and 15 September`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Slovak public holidays > are these days in 2027, with 8 May and 15 September back`
- `packages/core/src/modules/opening-hours/public-holidays.test.ts > Slovak public holidays > had 1 September until 2023 and 17 November until 2024`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > closes on a public holiday of the chosen country, over a season`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > treats a public holiday as an ordinary day when no country is chosen`
- `packages/core/src/modules/opening-hours/opening-hours-utils.test.ts > openingHoursOn > takes a covering exception over a public holiday and a season`
