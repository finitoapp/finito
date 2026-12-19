# 0024 Finito's sales export stands in Activity's header

Status: accepted
Date: 2026-12-19

## Context

closing/0015 put the export of sales at the end of Activity's sales
filters, a labelled button in the same row as the filter chips. On a small
phone the button took so much of the row that the chips were cut off. The
owner asked on 2026-12-19 for the export to move into the header, on the
right, as a back arrow stands on the left.

## Decision

- **The export is an icon button at the end of Activity's header**: a
  ghost download icon, named "Export prodejů" for a screen reader, the
  header's trailing control as a "+" is on a catalog list's.
- It stands over both of Activity's tabs, the sales and the statistics,
  as the header does; still behind `stats`, still opening the period sheet
  on the last month (closing/0015).
- The filter chips have their row to themselves.

## Alternatives considered

- **A row of its own under the chips**: a whole row for one button on
  every visit.
- **Only the icon, kept beside the chips**: the chips still lose its width
  on a small phone.
- **Only on the sales tab**: the header, drawn once over both tabs, would
  change as the tabs switch.

## Consequences

This narrows closing/0015's "Where".

## Enforced by

- `apps/native-app/src/features/activity/activity-layout.test.ts > the export of sales stands at the end of Activity's header, not beside the filters (navigation/0024)`
