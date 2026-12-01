import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  endOfISOWeek,
  startOfDay,
  startOfMinute,
} from "date-fns"

import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import { NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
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

/** Where Finito's list of offers files one (offer/0011). */
export type OfferGroup = "live" | "scheduled" | "draft" | "past"

/**
 * Live by `isOfferLive`; past once its end has gone by, whatever its status;
 * otherwise a draft is a draft and a published offer is scheduled. A
 * published offer that is neither live nor past can only start later, so
 * one with no validity is always live and never reaches "scheduled".
 */
export const offerGroup = (
  offer: Pick<OfferRow, "status" | "validFrom" | "validTo">,
  now: number
): OfferGroup => {
  if (isOfferLive(offer, now)) return "live"
  if (offer.validTo !== null && offer.validTo < now) return "past"
  return offer.status === "draft" ? "draft" : "scheduled"
}

export type OfferValidityPreset = "none" | "today" | "tomorrow" | "thisWeek"

export interface OfferValidity {
  readonly validFrom: TimestampMs | null
  readonly validTo: TimestampMs | null
}

/** Whole days on the device clock, from 00:00 of `from` to 23:59 of `to`. */
const wholeDays = (from: Date | number, to: Date | number): OfferValidity => ({
  validFrom: TimestampMs(startOfDay(from).getTime()),
  // 23:59, the end the validity picker gives a day (`validityDefaultTimes`).
  validTo: TimestampMs(startOfMinute(endOfDay(to)).getTime()),
})

const validityPresets = {
  none: () => ({ validFrom: null, validTo: null }),
  today: (now) => wholeDays(now, now),
  tomorrow: (now) => wholeDays(addDays(now, 1), addDays(now, 1)),
  thisWeek: (now) => wholeDays(now, endOfISOWeek(now)),
} satisfies Record<OfferValidityPreset, (now: number) => OfferValidity>

/**
 * The validity a one-tap preset sets (offer/0010): none, today, tomorrow, or
 * from today through this ISO week's Sunday.
 */
export const offerValidityPreset = (
  preset: OfferValidityPreset,
  now: number
): OfferValidity => validityPresets[preset](now)

/**
 * How many calendar days "Repeat tomorrow" moves an offer's validity
 * (offer/0010): from the day it starts, or ends when only its end is set,
 * to tomorrow on the device clock, so the copy is valid tomorrow at the
 * original's times of day; at least 1, so an offer already ahead moves to
 * its next day. `null` for an offer with no validity, which has no day to
 * repeat.
 */
export const repeatTomorrowShiftDays = (
  { validFrom, validTo }: OfferValidity,
  now: number
): number | null => {
  const day = validFrom ?? validTo
  return day === null
    ? null
    : Math.max(1, differenceInCalendarDays(addDays(now, 1), day))
}

/**
 * The catalog items an offer's lines were copied from, so the editor can
 * mark them as already in it (offer/0012). Takes `offerDetailQuery`'s row.
 */
export const offerCatalogItemIds = (offer: {
  readonly sections: ReadonlyArray<{
    readonly lines: ReadonlyArray<{
      readonly catalogItemId: CatalogItemId | null
    }>
  }>
}): ReadonlySet<CatalogItemId> =>
  new Set(
    offer.sections.flatMap((section) =>
      section.lines.flatMap((line) =>
        line.catalogItemId === null ? [] : [line.catalogItemId]
      )
    )
  )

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
