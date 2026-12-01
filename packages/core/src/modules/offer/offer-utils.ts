import { NonNegativeInteger } from "../shared/schema.ts"
import type { OfferLineRow, OfferRow } from "./offer.ts"

/** Published, and `now` (epoch ms) within its validity, both bounds included. */
export const isOfferLive = (
  offer: Pick<OfferRow, "status" | "validFrom" | "validTo">,
  now: number
): boolean =>
  offer.status === "published" &&
  (offer.validFrom === null || offer.validFrom <= now) &&
  (offer.validTo === null || now <= offer.validTo)

/** Shown on a business site's menu: every line but a `hidden` one. */
export const isOfferLineShown = (
  line: Pick<OfferLineRow, "availability">
): boolean => line.availability !== "hidden"

/**
 * The `sortOrder` writes that move row `id` one place up or down among its
 * siblings, given in order: none at an edge or for a row not among them. The
 * siblings are renumbered from 0 with the two swapped and only the changed
 * ones are written, which is the two in the usual case; a plain swap of the
 * two values would keep a tie that two devices appending at once left.
 */
export const moveSortOrders = <Id extends string>(
  siblings: ReadonlyArray<{
    readonly id: Id
    readonly sortOrder: NonNegativeInteger
  }>,
  id: Id,
  direction: "up" | "down"
): ReadonlyArray<{
  readonly id: Id
  readonly sortOrder: NonNegativeInteger
}> => {
  const index = siblings.findIndex((row) => row.id === id)
  const target = direction === "up" ? index - 1 : index + 1
  const moved = siblings[index]
  const neighbour = siblings[target]
  if (moved === undefined || neighbour === undefined) return []

  return siblings
    .with(index, neighbour)
    .with(target, moved)
    .flatMap((row, sortOrder) =>
      row.sortOrder === sortOrder
        ? []
        : [{ id: row.id, sortOrder: NonNegativeInteger(sortOrder) }]
    )
}
