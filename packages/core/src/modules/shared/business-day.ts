import { isSameDay, setHours, startOfDay, subDays } from "date-fns"

/**
 * The business day `at` belongs to, as its local midnight (settings/0014): a
 * day runs from `dayEndHour` to the same hour of the next one, so a sale
 * before that hour belongs to the day before. It goes by the clock on the
 * wall rather than by subtracting hours, which a DST change would shift.
 */
export const businessDayOf = (at: Date, dayEndHour: number): Date => {
  const day = startOfDay(at)
  return at.getHours() < dayEndHour ? subDays(day, 1) : day
}

/** The moment the business day of the calendar day `day` starts. */
export const businessDayStart = (day: Date, dayEndHour: number): Date =>
  setHours(startOfDay(day), dayEndHour)

export const isSameBusinessDay = (
  a: Date,
  b: Date,
  dayEndHour: number
): boolean =>
  isSameDay(businessDayOf(a, dayEndHour), businessDayOf(b, dayEndHour))
