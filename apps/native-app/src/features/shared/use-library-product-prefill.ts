import type { CategoryChoice } from "@payky/app-shared/catalog-category-choice"
import type { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import {
  clearedPrefillFields,
  type LibraryPrefillFields,
  type LibraryProductPrefill,
  libraryPrefillFields,
  libraryProductPrefill,
} from "@payky/app-shared/library-product-prefill"
import type { LibraryProduct } from "@payky/core/integrations/product-library/product-library-client"
import { catalogCategoriesQuery } from "@payky/core/modules/catalog-category/catalog-category-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { useState } from "react"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useProductLibrary } from "../../hooks/use-product-library.ts"
import { useTranslation } from "../../hooks/use-translation.ts"

/**
 * What a create form fills in for a library product the merchant picked
 * (`libraryProductPrefill`), against this account's country, VAT rates and
 * categories and the device's language; `undefined` without a loaded
 * library. The forms read these queries already, so they preload them.
 */
export function useLibraryProductPrefill(): (
  product: LibraryProduct
) => LibraryProductPrefill | undefined {
  const { language } = useTranslation()
  const { library } = useProductLibrary()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const { data: taxRates } = useEvoluQuery(taxRatesQuery)
  const { data: categories } = useEvoluQuery(catalogCategoriesQuery)
  return (product) =>
    library === undefined
      ? undefined
      : libraryProductPrefill({
          library,
          product,
          language,
          country: legalEntity?.country ?? null,
          taxRates,
          categories,
        })
}

const noCategory: CategoryChoice = { kind: "none" }

/**
 * The fields of an item's create form a library product fills (catalog/0009,
 * catalog/0012): the name, the library product it links, the VAT rate and
 * the category. A pick fills the VAT rate and category only where the
 * merchant has not set them by hand (`libraryPrefillFields`). The link
 * survives any name the merchant types; only another pick or `unlink`
 * changes it.
 */
export function useLibraryItemFields({
  initialName = "",
  defaultTaxRateId,
}: {
  readonly initialName?: string
  readonly defaultTaxRateId: TaxRateId | typeof NO_OPTION
}) {
  const prefillFor = useLibraryProductPrefill()
  const [name, setName] = useState(initialName)
  const [libraryProductId, setLibraryProductId] =
    useState<NonEmptyString255 | null>(null)
  const [initial] = useState<LibraryPrefillFields>(() => ({
    taxRateId: defaultTaxRateId,
    category: noCategory,
  }))
  const [fields, setFields] = useState(initial)
  const [chosen, setChosen] = useState({ taxRateId: false, category: false })

  /** Fills the form from a prefill, the merchant's own choices kept. */
  const apply = (prefill: LibraryProductPrefill) => {
    setName(prefill.name)
    setLibraryProductId(prefill.libraryProductId)
    setFields((current) =>
      libraryPrefillFields({ prefill, current, initial, chosen })
    )
  }

  return {
    name,
    libraryProductId,
    taxRateId: fields.taxRateId,
    category: fields.category,
    /** The name as typed, or filled in from elsewhere (an Open Facts lookup's). */
    setName,
    chooseTaxRate: (taxRateId: TaxRateId | typeof NO_OPTION) => {
      setFields((current) => ({ ...current, taxRateId }))
      setChosen((current) => ({ ...current, taxRateId: true }))
    },
    chooseCategory: (category: CategoryChoice) => {
      setFields((current) => ({ ...current, category }))
      setChosen((current) => ({ ...current, category: true }))
    },
    unlink: () => setLibraryProductId(null),
    /**
     * Empties the name and the library link for the next item, keeping a
     * VAT rate or category chosen by hand (`clearedPrefillFields`), as the
     * catalog editor's create row does once it saved one (catalog/0010).
     */
    clear: () => {
      setName("")
      setLibraryProductId(null)
      setFields((current) => clearedPrefillFields({ current, initial, chosen }))
    },
    /** Fills the form from a picked product; `false` when it cannot. */
    pick: (product: LibraryProduct): boolean => {
      const prefill = prefillFor(product)
      if (prefill === undefined) return false
      apply(prefill)
      return true
    },
  }
}
