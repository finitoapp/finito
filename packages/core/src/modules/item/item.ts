import type { IndexesConfig } from "@evolu/common/local-first"

import { BusinessActivityId } from "../business-activity/business-activity-types.ts"
import { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  IntegerSchema,
  NonEmptyString255Schema,
} from "../shared/schema.ts"
import { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import { ItemId } from "./item-types.ts"

export const item = {
  id: ItemId,
  catalogItemId: CatalogItemId.nullable(),
  name: NonEmptyString255Schema,
  description: NonEmptyString255Schema.nullable(),
  currency: FiatCurrencySchema,
  unitAmount: IntegerSchema,
  unit: NonEmptyString255Schema.nullable(),
  /**
   * Frozen at snapshot time — see `createItemIdFromSnapshot` in
   * `item-utils.ts`, which includes this field in the content hash so a
   * later change to the source `catalogItem.taxRateId` produces a new
   * `item` row instead of mutating this one in place.
   */
  taxRateId: TaxRateId.nullable(),
  /**
   * The catalog item's business activity, frozen at snapshot time like
   * `taxRateId` (catalog/0017): moving the catalog item to another activity
   * changes only later sales. `null` is the default activity, and is what
   * every snapshot without a catalog item carries. `createItemIdFromSnapshot`
   * hashes it only when it is not `null`, so every id made before it
   * existed stays the same.
   */
  businessActivityId: BusinessActivityId.nullable(),
} as const

export const itemIndexes = ((create) => [
  create("item_catalogItemId").on("item").column("catalogItemId"),
]) satisfies IndexesConfig

export type ItemRow = InferTable<typeof item>
