import { businessDayOf } from "@payky/core/modules/shared/business-day"
import { isSameDay } from "date-fns"

export interface DayGroup<T> {
  /** The day's local midnight. */
  readonly date: Date
  readonly items: ReadonlyArray<T>
}

/**
 * Splits `items` into consecutive runs sharing the same local day, which ends
 * at `dayEndHour` (settings/0014), at midnight unless given, preserving input
 * order within and across groups. Doesn't sort — callers order their own query
 * (e.g. `createdAt` desc) and this just chunks that order by day, so
 * out-of-order input would produce more, smaller groups instead of merging
 * same-day items that aren't adjacent.
 */
export function groupByDay<T>(
  items: ReadonlyArray<T>,
  getDate: (item: T) => Date,
  dayEndHour = 0
): ReadonlyArray<DayGroup<T>> {
  const groups: Array<{ date: Date; items: T[] }> = []

  for (const item of items) {
    const date = businessDayOf(getDate(item), dayEndHour)
    const lastGroup = groups[groups.length - 1]

    if (lastGroup !== undefined && isSameDay(lastGroup.date, date)) {
      lastGroup.items.push(item)
    } else {
      groups.push({ date, items: [item] })
    }
  }

  return groups
}
