import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/**
 * A section's key: its category's id, the items without one, or a category
 * queued library products wait to make (catalog/0011).
 */
export type SectionKey = CatalogCategoryId | "uncategorized" | `new:${string}`

/** The key of the section of a category not made yet (catalog/0011). */
export const newSectionKey = (name: string): SectionKey => `new:${name}`

/** What a search over catalog items reads. */
interface SearchedItem {
  readonly name: string
  readonly internalName: string | null
  readonly sku: string | null
  readonly scanCode: string | null
}

/**
 * Whether a search already folded by `foldDiacritics` finds the item among
 * items in memory, as `catalogItemsPageQuery`'s SQL search does.
 */
const matchesItemSearch = (item: SearchedItem, term: string): boolean =>
  [item.name, item.internalName, item.sku, item.scanCode].some(
    (field) => field !== null && foldDiacritics(field).includes(term)
  )

/** What a section reads of a catalog item to place it and find it. */
interface SectionedItem extends SearchedItem {
  readonly categoryId: CatalogCategoryId | null
}

interface SectionCategory {
  readonly id: CatalogCategoryId
  readonly name: NonEmptyString255
}

/** One category and its items, as `SectionList` takes it. */
export interface CatalogItemSection<Item> {
  readonly key: SectionKey
  /**
   * `null` for the items without a category, shown last, and for a category
   * not made yet (`newName`).
   */
  readonly category: SectionCategory | null
  /** A category queued library products wait to make, holding only them. */
  readonly newName?: NonEmptyString255
  readonly data: ReadonlyArray<Item>
}

/**
 * The catalog by category, for its editor (catalog/0010) and for the
 * favorites' picker, which leaves the empty ones out: every category in its
 * order, empty ones included, for an item is typed into its category's
 * section, each with its items in theirs, discounts included; then the
 * items without a category (or of a deleted one), shown while it has any or
 * while there are no categories to type into. A search keeps the items whose
 * name, internal name, SKU or scan code holds it, case and diacritics aside,
 * and only the sections left with any.
 *
 * Library products queued for a price (catalog/0011) show in their sections:
 * a category they wait to make (`newCategories`) gets a section of its own
 * after the others, and the uncategorized shows while one of them goes
 * there (`pendingUncategorized`).
 */
export const catalogItemSections = <Item extends SectionedItem>({
  items,
  categories,
  search,
  newCategories = [],
  pendingUncategorized = false,
}: {
  readonly items: ReadonlyArray<Item>
  readonly categories: ReadonlyArray<SectionCategory>
  readonly search: string
  readonly newCategories?: ReadonlyArray<NonEmptyString255>
  readonly pendingUncategorized?: boolean
}): ReadonlyArray<CatalogItemSection<Item>> => {
  const term = foldDiacritics(search.trim())
  const shown =
    term === "" ? items : items.filter((item) => matchesItemSearch(item, term))
  const known = new Set(categories.map((category) => category.id))
  const sections = categories.map(
    (category): CatalogItemSection<Item> => ({
      key: category.id,
      category,
      data: shown.filter((item) => item.categoryId === category.id),
    })
  )
  const uncategorized = shown.filter(
    (item) => item.categoryId === null || !known.has(item.categoryId)
  )
  const pending = newCategories.map(
    (newName): CatalogItemSection<Item> => ({
      key: newSectionKey(newName),
      category: null,
      newName,
      data: [],
    })
  )
  const all: ReadonlyArray<CatalogItemSection<Item>> = [
    ...sections,
    ...pending,
    ...(uncategorized.length > 0 ||
    categories.length === 0 ||
    pendingUncategorized
      ? [
          {
            key: "uncategorized" as const,
            category: null,
            data: uncategorized,
          },
        ]
      : []),
  ]
  return term === "" ? all : all.filter((section) => section.data.length > 0)
}
