# 0014 The business day ends at the hour the account chooses

Status: accepted
Date: 2026-12-28

## Context

A restaurant that closes after midnight asked (2026-12-28) to see its sales
by its own day instead of splitting each evening at midnight. A tab opened
at 23:00 and paid at 1:00 was listed under one day and counted in the next
(navigation/0023), and the expected cash of an evening was in two days of
Statistics.

Dotykačka has "Vlastní konec dne", one time set for the account and then
switched on in each report. Lightspeed has a custom business day per
location for its sales reports, its other reports staying on calendar days.

## Decision

- **One setting for the account**, Settings › Sales › End of day
  (`appSettings.dayEndHour`): midnight, the default, or a whole hour from
  1:00 to 8:00. It needs `settings`, like the tips.
- **What goes by it, in Finito**: Activity's sales (their day cards, a
  day's totals, "Today" and "Yesterday", and whether a payment was made on
  another day than its bill was opened) and Statistics (every period, the
  month's start, the expected cash, the charts and the weekday of the
  heatmap). A sale before the hour belongs to the day before.
- **What keeps calendar days**: documents, transactions, Accounting's
  summaries, both exports, EET, and the numbers of documents and payments.
  The day of supply decides a sale's VAT period. A payment's date is in the
  symbols its transfer is matched by (payment/0039).
- **The sales export says so**: while the day ends after midnight, its sheet
  says that it counts days from midnight, since a day of the file then
  differs from the same day in Statistics.
- **Nothing is stored on a sale.** The day is worked out when it is drawn,
  so a change regroups past sales too and can be taken back.
- The day goes by the clock on the wall (`businessDayOf`), not by
  subtracting hours, which would misplace sales on the days the time
  changes.

## Alternatives considered

- **A switch in each report**, as Dotykačka has. The same day would then
  show different figures on two screens.
- **Taking the hour from the opening hours.** No opening interval crosses
  midnight (opening-hours/0002), and not every account keeps them.
- **Any minute.** The statistics sum sales by whole hours
  (`salesByHourQuery`), and the setting is meant to fall when nobody sells.
- **The sales export by the business day.** Its rows carry a day of supply
  and VAT by rate. The user decided on 2026-12-28 to keep it on calendar
  days.

## Consequences

- A payment made after midnight is numbered by its calendar date, so it
  stands under the day before with the next day's number.
- A device on an older version, and Payky's web app, count from midnight.
- Statistics' VAT recap of a month may differ from Accounting's by the last
  night's sales.

## Enforced by

- `packages/core/src/modules/shared/business-day.test.ts > a business day ends at the account's hour > counts what comes before the hour to the day before, across a month's end too`
- `packages/core/src/modules/shared/business-day.test.ts > a business day ends at the account's hour > is the calendar day when it ends at midnight`
- `packages/core/src/modules/shared/business-day.test.ts > a business day ends at the account's hour > goes by the clock on the wall when the time changes`
- `packages/core/src/modules/sales-stats/sales-stats-utils.test.ts > a day ending at 4:00 (settings/0014) > today is the evening before until its hour comes, a week earlier up to the same time`
- `packages/core/src/modules/sales-stats/sales-stats-utils.test.ts > a day ending at 4:00 (settings/0014) > month to date is the month the night belongs to, against as many days of the one before`
- `packages/core/src/modules/sales-stats/sales-stats-utils.test.ts > a day ending at 4:00 (settings/0014) > charts a night's sales on the day it began, by day and by weekday`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > getDayEndHour > is midnight until the account picks an hour, and for an hour this version does not offer`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setDayEndHour > saves the hour, and midnight again`
- `packages/app-shared/src/group-by-day.test.ts > groupByDay > keeps the hours before a later day's end on the day before`
- `apps/native-app/src/features/activity/sales.test.ts > a day's totals count the payments made that day > counts a tab paid before the account's day ends on the day it was opened`
- `apps/native-app/src/core/route-access.test.ts > native route access > matches a dynamic segment and prefers the static sibling`
