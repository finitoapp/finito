import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/** What a search over catalog items reads. */
export interface SearchedItem {
  readonly name: string
  readonly internalName: string | null
  readonly sku: string | null
  readonly scanCode: string | null
}

/**
 * Whether a search already folded by `foldDiacritics` finds the item among
 * items in memory, as `catalogItemsPageQuery`'s SQL search does.
 */
export const matchesItemSearch = (item: SearchedItem, term: string): boolean =>
  [item.name, item.internalName, item.sku, item.scanCode].some(
    (field) => field !== null && foldDiacritics(field).includes(term)
  )
