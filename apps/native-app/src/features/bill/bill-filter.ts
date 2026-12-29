import type { CategoryFilter } from "@payky/core/modules/catalog-item/catalog-item-types"

/**
 * What the bill's grid shows (navigation/0025): the catalog's category
 * filters, "on the bill" (only what the bill holds) and the favorites.
 */
export type BillItemFilter = CategoryFilter | "inBill" | "favorites"

/**
 * Where a bill opens: on favorites once there is one. Read once as the cart
 * mounts, so a first favorite added later does not switch an open bill.
 */
export const initialBillFilter = (favoriteCount: number): BillItemFilter =>
  favoriteCount > 0 ? "favorites" : "all"

/**
 * The filter the grid and the chips show. Favorites give way to "all" while
 * a search is typed, which covers the whole catalog, and when there is none
 * and the viewer could not pick one; the chosen filter stays, so they come
 * back once the search is cleared.
 */
export const shownBillFilter = ({
  filter,
  searching,
  favoriteCount,
  canEdit,
}: {
  readonly filter: BillItemFilter
  readonly searching: boolean
  readonly favoriteCount: number
  readonly canEdit: boolean
}): BillItemFilter =>
  filter === "favorites" && (searching || (favoriteCount === 0 && !canEdit))
    ? "all"
    : filter

/**
 * Whether the bill offers the favorites' chip: with a favorite to everyone,
 * without one only to who can pick it, once there is an item to pick.
 */
export const offersFavorites = ({
  favoriteCount,
  canEdit,
  itemCount,
}: {
  readonly favoriteCount: number
  readonly canEdit: boolean
  readonly itemCount: number
}): boolean => favoriteCount > 0 || (canEdit && itemCount > 0)
