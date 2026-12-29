import type { IndexesConfig } from "@evolu/common/local-first"

import { BusinessActivityId } from "../business-activity/business-activity-types.ts"
import { CatalogCategoryId } from "../catalog-category/catalog-category-types.ts"
import { DeviceId } from "../device/device-types.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  IntegerSchema,
  NonEmptyString255Schema,
  NonNegativeIntegerSchema,
  PositiveNumberSchema,
  SqliteTrueSchema,
} from "../shared/schema.ts"
import { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import { CatalogItemId } from "./catalog-item-types.ts"

export const catalogItem = {
  id: CatalogItemId,
  deviceId: DeviceId.nullable(),
  categoryId: CatalogCategoryId.nullable(),
  name: NonEmptyString255Schema,
  description: NonEmptyString255Schema.nullable(),
  internalName: NonEmptyString255Schema.nullable(),
  internalDescription: NonEmptyString255Schema.nullable(),
  sku: NonEmptyString255Schema.nullable(),
  currency: FiatCurrencySchema,
  unitAmount: IntegerSchema.nullable(),
  unit: NonEmptyString255Schema.nullable(),
  unitQuantity: PositiveNumberSchema.nullable(),
  customPrice: SqliteTrueSchema.nullable(),
  customUnitQuantity: SqliteTrueSchema.nullable(),
  customName: SqliteTrueSchema.nullable(),
  sortOrder: NonNegativeIntegerSchema,
  scanCode: NonEmptyString255Schema.nullable(),
  /** `null` supports non-VAT-payer tenants and items with no tax assigned yet. */
  taxRateId: TaxRateId.nullable(),
  /**
   * The product library's product the item came from. Its picture is
   * resolved through the loaded library, so a re-generated picture reaches
   * the item; never copied into the `item` snapshot, since a picture is not
   * part of what was sold.
   */
  libraryProductId: NonEmptyString255Schema.nullable(),
  /**
   * The business activity the item is sold under (catalog/0017); `null` is
   * the default one, never written as `defaultBusinessActivityId`, so one
   * meaning has one value. Copied into the `item` snapshot at sale.
   */
  businessActivityId: BusinessActivityId.nullable(),
  /**
   * The item's place among the keypad's tiles (payment/0041); `null` keeps it
   * off the keypad. Any live tile hides the built-in ones.
   */
  keypadSortOrder: NonNegativeIntegerSchema.nullable(),
  /**
   * The item's place among the favorites Finito's bill opens on
   * (catalog/0023); `null` for no favorite. Independent of
   * `keypadSortOrder`, and unindexed: the bill takes its favorites out of
   * `catalogItemsQuery`, which it holds anyway.
   */
  favoriteSortOrder: NonNegativeIntegerSchema.nullable(),
} as const

/**
 * `sortOrder` carries the catalog's own order, so every listing sorts by it
 * (`catalogItemsQuery`, `catalogItemsPageQuery`) and appending an item asks
 * for its highest value (`lastCatalogItemSortOrderQuery`). A catalog can run
 * to thousands of items, which is the size at which sorting them per query
 * starts to show.
 */
export const catalogItemIndexes = ((create) => [
  create("catalogItem_sortOrder").on("catalogItem").column("sortOrder"),
  // The keypad reads its few tiles out of the whole catalog at every start.
  create("catalogItem_keypadSortOrder")
    .on("catalogItem")
    .column("keypadSortOrder"),
]) satisfies IndexesConfig

export type CatalogItem = typeof catalogItem
export type CatalogItemRow = InferTable<typeof catalogItem>
