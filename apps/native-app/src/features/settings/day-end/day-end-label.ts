import { formatTime } from "@payky/app-shared/format-date"
import type { DayEndHour } from "@payky/core/modules/app-settings/app-settings-types"
import type { useTranslation } from "../../../hooks/use-translation.ts"

/** The hour a day ends at as the merchant reads it: "Midnight", "4:00". */
export const dayEndLabel = (
  hour: DayEndHour,
  t: ReturnType<typeof useTranslation>["t"],
  locale: string
): string =>
  hour === 0
    ? t("settings.dayEnd.midnight")
    : formatTime(new Date(2024, 0, 1, hour), locale)
