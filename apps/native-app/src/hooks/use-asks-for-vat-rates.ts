import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { asksForVatRates } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { useAtomValue } from "jotai"
import { useCallback } from "react"
import { evoluAtom } from "../atoms/evolu.ts"
import { useEvoluQuery, usePreloadEvoluQueries } from "./use-evolu-query.ts"

const ratesAskedQueries = [legalEntityQuery, settingsQuery]

export function useAsksForVatRates(): boolean {
  usePreloadEvoluQueries(ratesAskedQueries)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  return asksForVatRates(legalEntity, settings)
}

export function useLoadRatesAskedAtTheTill() {
  const evolu = useAtomValue(evoluAtom)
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
