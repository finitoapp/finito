import { ok, type Task } from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import { NonNegativeInteger } from "../shared/schema.ts"
import { favoriteItemPlacesQuery } from "./catalog-item-queries.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"

/**
 * Makes an item a favorite (catalog/0023), after the last one of any
 * currency, or takes it off. An item that already is one keeps its place.
 */
export const setItemFavorite =
  ({
    id,
    favorite,
  }: {
    readonly id: CatalogItemId
    readonly favorite: boolean
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const places = favorite
      ? await evolu.loadQuery(favoriteItemPlacesQuery)
      : []
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (places.some((place) => place.id === id)) return ok()
    const favoriteSortOrder = favorite
      ? NonNegativeInteger(
          Math.max(-1, ...places.map((place) => place.favoriteSortOrder)) + 1
        )
      : null
    await runMutationWithCompletion((options) =>
      evolu.update(
        "catalogItem",
        { id, favoriteSortOrder },
        { ...options, owner: evoluOwner }
      )
    )
    return ok()
  }

/**
 * Puts the favorites in this order, in one batch that writes only the items
 * whose place changes. An item no longer a favorite, taken off meanwhile
 * from another device, stays off; a favorite not named, one of another
 * currency or just added elsewhere, keeps its place.
 */
export const orderFavoriteItems =
  (
    ids: ReadonlyArray<CatalogItemId>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const places = new Map(
      (await evolu.loadQuery(favoriteItemPlacesQuery)).map((place) => [
        place.id,
        place.favoriteSortOrder,
      ])
    )
    const moved = ids
      .filter((id) => places.has(id))
      .flatMap((id, index) =>
        places.get(id) === index
          ? []
          : [{ id, favoriteSortOrder: NonNegativeInteger(index) }]
      )
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (moved.length === 0) return ok()
    await runMutationWithCompletion((options) => {
      for (const place of moved) {
        evolu.update("catalogItem", place, { ...options, owner: evoluOwner })
      }
    })
    return ok()
  }
