import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import { isDiscountPrice } from "@payky/core/modules/catalog-item/catalog-item-utils"
import type { OfferLineSource } from "@payky/core/modules/offer/offer-actions"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/** A catalog item as the offer editor offers it: a line's source, and its category. */
export interface OfferableItem extends OfferLineSource {
  readonly id: CatalogItemId
  readonly categoryId: CatalogCategoryId | null
}

/** Whether an item's name or internal name holds `term`, already `foldDiacritics`ed. */
export const catalogItemMatches = (
  item: { readonly name: string; readonly internalName: string | null },
  term: string
): boolean =>
  foldDiacritics(`${item.name} ${item.internalName ?? ""}`).includes(term)

/**
 * The catalog items a dish typed in the editor may be (offer/0012): up to
 * `limit` whose name or internal name holds what is typed, case and
 * diacritics ignored, those whose name starts with it first, discounts
 * (catalog/0002) left out; none for nothing typed.
 */
export const suggestCatalogItems = <
  Item extends OfferableItem & { readonly internalName: string | null },
>(
  items: ReadonlyArray<Item>,
  typed: string,
  limit = 5
): ReadonlyArray<Item> => {
  const term = foldDiacritics(typed.trim())
  if (term === "") return []
  const matching = items.filter(
    (item) =>
      !isDiscountPrice(item.unitAmount) && catalogItemMatches(item, term)
  )
  const leading = matching.filter((item) =>
    foldDiacritics(item.name).startsWith(term)
  )
  return [
    ...leading,
    ...matching.filter((item) => !leading.includes(item)),
  ].slice(0, limit)
}

/**
 * One category's items, as the catalog panel heads them and "+ whole
 * category" turns them into a section (offer/0012). `null` is the
 * uncategorized group, which the caller names.
 */
export interface CatalogSection<Item extends OfferableItem = OfferableItem> {
  readonly categoryId: CatalogCategoryId | null
  readonly name: NonEmptyString255 | null
  readonly items: ReadonlyArray<Item>
}

/**
 * The catalog grouped for a menu: the categories in their own order, each
 * with its items in theirs, the uncategorized (or of a deleted category)
 * last, empty groups and discounts (catalog/0002) left out.
 */
export const catalogSections = <Item extends OfferableItem>(
  items: ReadonlyArray<Item>,
  categories: ReadonlyArray<{
    readonly id: CatalogCategoryId
    readonly name: NonEmptyString255
  }>
): ReadonlyArray<CatalogSection<Item>> => {
  const offerable = items.filter((item) => !isDiscountPrice(item.unitAmount))
  const known = new Set<CatalogItemId>()
  const grouped = categories.map((category) => {
    const inCategory = offerable.filter(
      (item) => item.categoryId === category.id
    )
    for (const item of inCategory) known.add(item.id)
    return { categoryId: category.id, name: category.name, items: inCategory }
  })
  const rest = offerable.filter((item) => !known.has(item.id))
  return [...grouped, { categoryId: null, name: null, items: rest }].filter(
    (section) => section.items.length > 0
  )
}
