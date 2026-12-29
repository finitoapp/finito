import type { CatalogItemFormErrors } from "@payky/app-shared/catalog-item-form-schema"
import { parseCatalogItemForm } from "@payky/app-shared/catalog-item-form-schema"
import type { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import type {
  FiatCurrency,
  Integer,
  NonEmptyString255,
} from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/**
 * `text` without the code a hardware scan just typed at its end: a scan
 * acts, so a focused field it typed into gets back what it held.
 */
export const withoutScan = (text: string, code: string): string =>
  text.endsWith(code) ? text.slice(0, -code.length) : text

/**
 * The item of a section already spelling the name typed in its create row,
 * case, diacritics and surrounding spaces aside: a warning, never a refusal,
 * for two cafés may sell two "Latte" (catalog/0010).
 */
export const sameNameItem = <Item extends { readonly name: string }>(
  items: ReadonlyArray<Item>,
  typed: string
): Item | undefined => {
  const term = foldDiacritics(typed.trim())
  return term === ""
    ? undefined
    : items.find((item) => foldDiacritics(item.name.trim()) === term)
}

/** What a create row does when the merchant submits it from its price or VAT rate. */
export type NewItemSubmit =
  /** Nothing named yet: the cursor goes to the name. */
  | { readonly kind: "name" }
  | { readonly kind: "invalid"; readonly errors: CatalogItemFormErrors }
  | {
      readonly kind: "save"
      readonly values: {
        readonly name: NonEmptyString255
        readonly unitAmount: Integer | null
        readonly taxRateId: TaxRateId | null
      }
    }

/** A price typed with a minus, a hyphen or the minus sign alike. */
const signed = (price: string): boolean => /^\s*[-\u2212]/u.test(price)

/**
 * A create row's submit (catalog/0010): its name, its price typed without a
 * sign in the account's currency (a discount comes only from the full form,
 * catalog/0002) and its VAT rate, judged as the full form judges them
 * (`parseCatalogItemForm`), a zero price needing a VAT rate from a VAT payer
 * (catalog/0001). A price typed with a minus is refused with the way to a
 * discount, the header menu's full form, rather than as one that does not
 * read.
 */
export const newItemSubmit = (
  row: {
    readonly name: string
    readonly price: string
    readonly taxRateId: TaxRateId | typeof NO_OPTION
  },
  context: {
    readonly currency: FiatCurrency
    readonly legalEntity: Pick<LegalEntityRow, "vatPayer"> | undefined
    readonly asksForVatRates: boolean
  }
): NewItemSubmit => {
  if (row.name.trim() === "") return { kind: "name" }
  const parsed = parseCatalogItemForm(
    {
      name: row.name,
      price: row.price,
      description: "",
      internalName: "",
      internalDescription: "",
      sku: "",
      scanCode: "",
    },
    { ...context, taxRateId: row.taxRateId, discount: false }
  )
  return parsed.ok
    ? {
        kind: "save",
        values: {
          name: parsed.value.name,
          unitAmount: parsed.value.price,
          taxRateId: parsed.value.taxRateId,
        },
      }
    : {
        kind: "invalid",
        errors: signed(row.price)
          ? { ...parsed.error, price: "catalog.editor.newItem.discount" }
          : parsed.error,
      }
}
