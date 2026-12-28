import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import type { DayEndHour } from "@payky/core/modules/app-settings/app-settings-types"
import { getDayEndHour } from "@payky/core/modules/app-settings/app-settings-utils"
import { useEvoluQuery } from "./use-evolu-query.ts"

/**
 * The hour the account's business day ends at (settings/0014), which the
 * sales by day and the statistics go by. Accounting, its exports and EET
 * keep calendar days.
 */
export const useDayEndHour = (): DayEndHour => {
  const [settings] = useEvoluQuery(settingsQuery).data
  return getDayEndHour(settings)
}
