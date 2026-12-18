import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import { keypadTileItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import {
  type KeypadTile,
  keypadTiles,
  type ShownBuiltInKeypadTile,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import {
  asksForVatRates,
  isVatPayer,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { taxRatePercentageToDecimalString } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { useAtomValue } from "jotai"
import { useCallback } from "react"
import { evoluAtom } from "../atoms/evolu.ts"
import { useEvoluQuery, usePreloadEvoluQueries } from "./use-evolu-query.ts"
import { useTranslation } from "./use-translation.ts"

/** What the keypad's tiles are made of (payment/0041). */
export const keypadTilesQueries = [
  legalEntityQuery,
  settingsQuery,
  activeTaxRatesQuery,
  keypadTileItemsQuery,
]

/**
 * What `isKeypadTileEligible` judges an item against: whether the account
 * asks for rates, and its currency.
 */
export function useKeypadTileEligibility(): {
  readonly asksForVatRates: boolean
  readonly currency: FiatCurrency
} {
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  return {
    asksForVatRates: asksForVatRates(legalEntity, settings),
    currency: getFiatCurrency(settings),
  }
}

/** What home's keypad sells by (payment/0041), as the account is now. */
export function useKeypadTiles(): ReturnType<typeof keypadTiles> {
  usePreloadEvoluQueries(keypadTilesQueries)
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const eligibility = useKeypadTileEligibility()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const { data: catalogItems } = useEvoluQuery(keypadTileItemsQuery)
  return keypadTiles({
    vatPayer: isVatPayer(legalEntity),
    ...eligibility,
    taxRates,
    catalogItems,
  })
}

/**
 * The keypad's tiles read again when Charge is pressed: another device may
 * have changed them since the keypad was drawn.
 */
export function useLoadKeypadTiles() {
  const evolu = useAtomValue(evoluAtom)
  return useCallback(async () => {
    const [[legalEntity], [settings], taxRates, catalogItems] =
      await Promise.all([
        evolu.loadQuery(legalEntityQuery),
        evolu.loadQuery(settingsQuery),
        evolu.loadQuery(activeTaxRatesQuery),
        evolu.loadQuery(keypadTileItemsQuery),
      ])
    return keypadTiles({
      vatPayer: isVatPayer(legalEntity),
      asksForVatRates: asksForVatRates(legalEntity, settings),
      currency: getFiatCurrency(settings),
      taxRates,
      catalogItems,
    })
  }, [evolu])
}

/**
 * A tile's name and its rate as the keypad shows them: a built-in one in
 * the app's language, the rate "12%" while the tile has one that is active.
 */
export function useKeypadTileLabel() {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  return useCallback(
    (tile: KeypadTile | ShownBuiltInKeypadTile) => {
      const name =
        tile.kind === "builtIn" && tile.key !== undefined
          ? t(`taxRatePrompt.generalItem.${tile.key}`)
          : tile.name
      const taxRate = taxRates.find((rate) => rate.id === tile.taxRateId)
      return {
        name,
        rate:
          taxRate === undefined
            ? null
            : t("home.saleLines.rate", {
                rate: taxRatePercentageToDecimalString(taxRate.rate),
              }),
        percentage: taxRate?.rate ?? null,
      }
    },
    [t, taxRates]
  )
}
