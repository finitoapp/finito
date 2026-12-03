import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { asksForVatRates } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { useCallback } from "react"
import { useEvolu } from "@/hooks/use-evolu.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "@/hooks/use-evolu-query.ts"

const ratesAskedQueries = [legalEntityQuery, settingsQuery]

export function useAsksForVatRates(): boolean {
  usePreloadEvoluQueries(ratesAskedQueries)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  return asksForVatRates(legalEntity, settings)
}

export function useLoadRatesAskedAtTheTill() {
  const evolu = useEvolu()
  return useCallback(async () => {
    const [[legalEntity], [settings]] = await Promise.all([
      evolu.loadQuery(legalEntityQuery),
      evolu.loadQuery(settingsQuery),
    ])
    const ofItems = asksForVatRates(legalEntity, settings)
    return {
      ofItems,
      ofKeypadSale: ofItems && (settings?.keypadTaxRateId ?? null) === null,
    }
  }, [evolu])
}
