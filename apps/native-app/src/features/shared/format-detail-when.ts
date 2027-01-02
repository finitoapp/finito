import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { isSameDay } from "date-fns"
import type { useTranslation } from "../../hooks/use-translation.ts"

/**
 * A moment a screen states: "today 9:50" on `now`'s day, the
 * date and time otherwise.
 */
export function formatDetailWhen(
  value: Date,
  now: Date,
  t: ReturnType<typeof useTranslation>["t"],
  locale: string
): string {
  return isSameDay(value, now)
    ? t("paymentDetail.hero.today", { time: formatTime(value, locale) })
    : formatDateTime(value, locale)
}
