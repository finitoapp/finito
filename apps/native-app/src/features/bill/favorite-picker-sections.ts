import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"
import { matchesItemSearch, type SearchedItem } from "../shared/item-search.ts"

/** One category's items, as `SectionList` takes them; `null` the ones without a category. */
export interface FavoritePickerSection<Item> {
  readonly key: string
  readonly name: string | null
  readonly data: ReadonlyArray<Item>
}

/**
 * The favorite picker's items by category, the categories in their order,
 * then the items without one or of a deleted one, each group in the order
 * given; a search keeps the items it finds, and empty groups are left out.
 */
export const favoritePickerSections = <
  Item extends SearchedItem & {
    readonly categoryId: CatalogCategoryId | null
  },
>({
  items,
  categories,
  search,
}: {
  readonly items: ReadonlyArray<Item>
  readonly categories: ReadonlyArray<{
    readonly id: CatalogCategoryId
    readonly name: string
  }>
  readonly search: string
}): ReadonlyArray<FavoritePickerSection<Item>> => {
  const term = foldDiacritics(search.trim())
  const known = new Set(categories.map((category) => category.id))
  const groups = Map.groupBy(
    term === "" ? items : items.filter((item) => matchesItemSearch(item, term)),
    ({ categoryId }) =>
      categoryId !== null && known.has(categoryId) ? categoryId : null
  )
  return [...categories, { id: null, name: null }].flatMap(({ id, name }) => {
    const data = groups.get(id)
    return data === undefined
      ? []
      : [{ key: id ?? "uncategorized", name, data }]
  })
}
