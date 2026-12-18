import { id } from "@evolu/common"
import { standardSchemaToZod } from "../../zod-utils.ts"
import type { CatalogCategoryId } from "../catalog-category/catalog-category-types.ts"
import type { NonEmptyString255, NonNegativeInteger } from "../shared/schema.ts"
import type { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"

export const CatalogItemIdRaw = id("CatalogItem")
export const CatalogItemId = standardSchemaToZod(CatalogItemIdRaw)
export type CatalogItemId = typeof CatalogItemIdRaw.Output

export const unitCodes = [
  "GRM",
  "KGM",
  "TNE",
  "MLT",
  "LTR",
  "MTR",
  "MTK",
  "MTQ",
  "HUR",
] as const
export type UnitCode = (typeof unitCodes)[number]

export type CategoryFilter = "all" | "uncategorized" | CatalogCategoryId

/**
 * A catalog item made from a starter pack's library product. Its price is
 * the one the merchant typed — the library carries none — and never below
 * zero: a starter item is never a discount.
 */
export interface StarterItem {
  readonly name: NonEmptyString255
  readonly libraryProductId: NonEmptyString255
  readonly unitAmount: NonNegativeInteger
  /** The library category's name in the merchant's language. */
  readonly categoryName: NonEmptyString255 | null
  /**
   * The library's VAT for the account's country, matched against the
   * account's active rates when the item is planned; `null` for none.
   */
  readonly taxRatePercentage: TaxRatePercentage | null
}
