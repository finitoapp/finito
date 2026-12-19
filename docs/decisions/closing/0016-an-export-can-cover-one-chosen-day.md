# 0016 An export can cover one chosen day

Status: accepted
Date: 2026-12-19

## Context

The period sheet both exports share (closing/0008, closing/0014,
closing/0015) offers the last month, this month, or two chosen days. A
day's sales or documents then take choosing the same day twice. The user
asked on 2026-12-19 for a specific day in both exports.

## Decision

- The sheet offers a fourth period, **one day**, beside last month, this
  month and custom days. It starts on today by the Prague day
  (`exportPresetDays("today")`) and covers that day whole, as `exportRange`
  covers any period.
- The rest of the sheet is unchanged: last month is still the default, and
  Documents still opens it on the month it shows.

## Alternatives considered

- **Leave it to custom days**: two date fields to set to the same day for
  the most common short export.

## Consequences

- The four periods sit two by two in the sheet.

## Enforced by

- `apps/native-app/src/features/activity/closing-view.test.ts > the export of one day (closing/0016) > starts on today by the Prague day and covers that day whole`
