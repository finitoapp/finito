import type { OpeningIntervals } from "@payky/core/modules/opening-hours/opening-hours-types"

/** `09:00–12:00, 13:00–17:00`; `24:00` stays as it is stored. */
export const formatIntervals = (intervals: OpeningIntervals): string =>
  intervals.map(({ opens, closes }) => `${opens}–${closes}`).join(", ")
