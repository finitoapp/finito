import {
  openingHoursExceptionsQuery,
  openingHoursQuery,
  openingHoursSeasonsQuery,
} from "@payky/core/modules/opening-hours/opening-hours-queries"
import type { OpeningHoursData } from "@payky/core/modules/opening-hours/opening-hours-types"
import { decodeOpeningHours } from "@payky/core/modules/opening-hours/opening-hours-utils"
import { atom, useAtomValue } from "jotai"
import { openingHoursOwnerAtom } from "../../atoms/opening-hours.ts"
import {
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"

/** Read while opening hours are off, so their owner neither loads nor syncs. */
const noOpeningHoursOwnerAtom = atom(null)

/**
 * The business's opening hours as the reservation screens warn by them
 * (reservation/0006), read as Finito's opening hours screen reads them:
 * under the account's opening hours owner, its week, seasons and exceptions.
 * `null` while the account's opening hours are switched off, when neither the
 * owner nor the queries are read, and until a week is saved, as every day
 * would then read as closed.
 */
export function useOpeningHours(): OpeningHoursData | null {
  const on = useFeatureEnabled("openingHoursEnabled")
  const owner = useAtomValue(
    on ? openingHoursOwnerAtom : noOpeningHoursOwnerAtom
  )
  const hoursQuery = owner === null ? null : openingHoursQuery(owner.id)
  const seasonsQuery =
    owner === null ? null : openingHoursSeasonsQuery(owner.id)
  const exceptionsQuery =
    owner === null ? null : openingHoursExceptionsQuery(owner.id)
  usePreloadEvoluQueries([hoursQuery, seasonsQuery, exceptionsQuery])
  const openingHours = useOptionalEvoluQuery(hoursQuery).data
  const seasons = useOptionalEvoluQuery(seasonsQuery).data
  const exceptions = useOptionalEvoluQuery(exceptionsQuery).data
  return openingHours.length === 0
    ? null
    : decodeOpeningHours({ openingHours, seasons, exceptions })
}
