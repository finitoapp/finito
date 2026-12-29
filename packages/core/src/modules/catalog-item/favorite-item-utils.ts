import type { CatalogItemRow } from "./catalog-item.ts"

/**
 * The favorites among these items in the order staff gave them
 * (catalog/0023). Two devices apart may give two items one place, so the
 * catalog's own order and then the id settle it alike on every device. The
 * caller passes only items of the bill's currency.
 */
export const favoriteItems = <
  Item extends Pick<CatalogItemRow, "id" | "sortOrder" | "favoriteSortOrder">,
>(
  items: ReadonlyArray<Item>
): ReadonlyArray<Item> =>
  items
    .filter((item) => item.favoriteSortOrder !== null)
    .toSorted(
      (one, other) =>
        (one.favoriteSortOrder ?? 0) - (other.favoriteSortOrder ?? 0) ||
        one.sortOrder - other.sortOrder ||
        (one.id < other.id ? -1 : 1)
    )
