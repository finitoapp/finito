# 0010 An offer is scheduled in whole days on the device clock, and repeated for the next day

Status: accepted
Date: 2026-12-01

## Context

Most offers are a day's lunch menu or a week's specials. Setting a validity
took a date and a time for each end, and a daily menu was prepared by
duplicating yesterday's and moving both ends by hand. The validity is
stored in epoch ms (offer/0001), and the validity picker already gives a
bound picked by date only 00:00 or 23:59 on the device clock.

## Decision

- **Presets are whole days.** `offerValidityPreset` sets a validity in one
  tap: none (both ends open), today, tomorrow, or this week, from today
  through Sunday (an ISO week starts on Monday). Each runs from 00:00 of
  its first day to 23:59 of its last, on the device clock, as a bound
  picked by date only does.
- **Repeat tomorrow.** The offer's menu names it by the copy's day
  ("Repeat on Wed, Dec 2", `offers.repeatOn`). It copies an offer to be
  valid tomorrow at the original's times of day: `repeatTomorrowShiftDays`
  counts the calendar
  days on the device clock from the day the offer starts (or ends, when only
  its end is set) to tomorrow, at least one, so an offer already ahead moves
  to its next day; `duplicateOffer` with that `shiftDays` moves each set end
  by as many calendar days (`addDays`), so 23:59 stays 23:59 across a DST
  change rather than drifting by an hour, and an open end stays open. The
  copy keeps the original's name, as the date sets it apart, unless the name
  is the default one Finito gave a new offer for the original's day
  (`offers.dailyName` or `offers.defaultName` with its short date, "Daily
  menu Dec 1"): then the copy takes the same default name for its own day,
  "Daily menu Dec 2" (`repeatedOfferName`), rather than carry a date it is
  not valid on. The copy is a draft, as any duplicate is. An offer with no validity has no day to repeat, so
  Finito offers only Duplicate for it.

## Alternatives considered

- **Moving the copy one day after the original**: last week's menu, or one
  repeated a day late, would land in the past; the merchant repeats a menu
  for the day ahead.
- **Adding 24 hours**: on the two DST days a year the copy would start at
  01:00 or 23:00 and end an hour off.
- **Publishing the repeated offer at once**: a daily menu usually changes
  from one day to the next, so the copy waits as a draft to be edited and
  published, like any duplicate.
- **Ending a day at 23:59:59.999**: the picker shows and stores 23:59, and
  two ways to write the end of a day would show the same day differently.

## Consequences

- The device's timezone sets the days; a device in another timezone than
  the business would schedule the wrong day, as the picker already would.
- The last minute of a day, after 23:59, belongs to no preset.

## Enforced by

- `packages/core/src/modules/offer/offer-utils.test.ts > offerValidityPreset > sets whole days on the device clock, from 00:00 to 23:59`
- `packages/core/src/modules/offer/offer-utils.test.ts > offerValidityPreset > ends this week on Sunday, which is the last day of an ISO week`
- `packages/core/src/modules/offer/offer-utils.test.ts > offerValidityPreset > tomorrow keeps its 00:00 and 23:59 across a DST change`
- `packages/core/src/modules/offer/offer-utils.test.ts > repeatTomorrowShiftDays > moves the start's day to tomorrow, at least one day, across a DST change`
- `packages/core/src/modules/offer/offer-utils.test.ts > repeatTomorrowShiftDays > counts from the end when only it is set, and nothing with no validity`
- `apps/native-app/src/features/offers/offer-name.test.ts > repeatedOfferName > renames a default name of the original's day for the copy's day`
- `apps/native-app/src/features/offers/offer-name.test.ts > repeatedOfferName > keeps any other name, a default name of another day included`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > repeat tomorrow shifts each set bound by one calendar day across a DST change, an open bound stays open`
