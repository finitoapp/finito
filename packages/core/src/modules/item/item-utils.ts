import { createIdFromString } from "@evolu/common"

import type { CatalogItemRow } from "../catalog-item/catalog-item.ts"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import type { Integer } from "../shared/schema.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import type { ItemRow } from "./item.ts"
import type { ItemId } from "./item-types.ts"

export const createItemIdFromSnapshot = (
  snapshot: Omit<ItemRow, "id">
): ItemId =>
  createIdFromString<"Item">(
    JSON.stringify({
      catalogItemId: snapshot.catalogItemId,
      name: snapshot.name,
      description: snapshot.description,
      currency: snapshot.currency,
      unitAmount: snapshot.unitAmount,
      taxRateId: snapshot.taxRateId,
      // Only when set, so a default-activity snapshot keeps the id it had
      // before the column existed and splits no open bill's line.
      ...(snapshot.businessActivityId === null
        ? {}
        : { businessActivityId: snapshot.businessActivityId }),
      ...(snapshot.unit === null ? {} : { unit: snapshot.unit }),
    })
  )

export const createCatalogItemSnapshot = (
  catalogItem: CatalogItemRow & { readonly unitAmount: Integer }
): ItemRow => {
  const snapshot: Omit<ItemRow, "id"> = {
    catalogItemId: catalogItem.id,
    name: catalogItem.name,
    description: catalogItem.description,
    currency: catalogItem.currency,
    unitAmount: catalogItem.unitAmount,
    unit: catalogItem.unit,
    taxRateId: catalogItem.taxRateId,
    businessActivityId: catalogItem.businessActivityId,
  }

  return {
    ...snapshot,
    id: createItemIdFromSnapshot(snapshot),
  }
}

export const rateCatalogItemSellsAtOnBill = (
  billItems: ReadonlyArray<Pick<ItemRow, "catalogItemId" | "taxRateId">>,
  catalogItemId: CatalogItemId
): TaxRateId | null =>
  billItems.find(
    (item) => item.catalogItemId === catalogItemId && item.taxRateId !== null
  )?.taxRateId ?? null

/**
 * A snapshot with no catalog item behind it (a manual amount, a tip, a
 * keypad line): always the default business activity (catalog/0017).
 */
export const createStandaloneItemSnapshot = (
  input: Omit<ItemRow, "id" | "businessActivityId" | "unit">
): ItemRow => {
  const snapshot: Omit<ItemRow, "id"> = {
    ...input,
    businessActivityId: null,
    unit: null,
  }
  return { ...snapshot, id: createItemIdFromSnapshot(snapshot) }
}
