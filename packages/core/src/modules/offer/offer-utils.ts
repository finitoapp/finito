import {
  type FiatCurrency,
  type Integer,
  type NonEmptyString255,
  NonNegativeInteger,
  type TimestampMs,
} from "../shared/schema.ts"
import type { OfferLineRow, OfferRow, OfferSectionRow } from "./offer.ts"
import type { OfferId, OfferLineId, OfferSectionId } from "./offer-types.ts"

/** Published, and `now` (epoch ms) within its validity, both bounds included. */
export const isOfferLive = (
  offer: Pick<OfferRow, "status" | "validFrom" | "validTo">,
  now: number
): boolean =>
  offer.status === "published" &&
  (offer.validFrom === null || offer.validFrom <= now) &&
  (offer.validTo === null || now <= offer.validTo)

export interface PublicOfferLine {
  readonly id: OfferLineId
  readonly name: NonEmptyString255
  readonly description: NonEmptyString255 | null
  readonly currency: FiatCurrency
  readonly unitAmount: Integer
  readonly soldOut: boolean
  /** Its picture's library product, resolved where it is shown (offer/0005). */
  readonly libraryProductId: NonEmptyString255 | null
}

export interface PublicOfferSection {
  readonly id: OfferSectionId
  readonly name: NonEmptyString255
  readonly lines: ReadonlyArray<PublicOfferLine>
}

/** A live offer as the business site shows it. */
export interface PublicOffer {
  readonly id: OfferId
  readonly name: NonEmptyString255
  readonly validFrom: TimestampMs | null
  readonly validTo: TimestampMs | null
  readonly sections: ReadonlyArray<PublicOfferSection>
}

interface Ordered {
  readonly id: string
  readonly sortOrder: number
}

/** `sortOrder`, then id, as `offer-queries.ts` orders them. */
const bySortOrder = (a: Ordered, b: Ordered): number =>
  a.sortOrder - b.sortOrder || (a.id < b.id ? -1 : 1)

/**
 * The offers live at `now`, as the business site shows them and Finito's
 * "on the site now" tells: the soonest to end first, open-ended ones last,
 * then by name. Sections and lines in their order; a hidden line is left
 * out, and so is a section left with no line. Takes the owner's rows that
 * are not deleted, so a deleted offer or section takes its children with it:
 * a child whose parent is not among them is never reached.
 */
export const toPublicOffers = (
  {
    offers,
    sections,
    lines,
  }: {
    readonly offers: ReadonlyArray<
      Pick<OfferRow, "id" | "name" | "status" | "validFrom" | "validTo">
    >
    readonly sections: ReadonlyArray<
      Pick<OfferSectionRow, "id" | "offerId" | "name" | "sortOrder">
    >
    readonly lines: ReadonlyArray<
      Pick<
        OfferLineRow,
        | "id"
        | "offerSectionId"
        | "name"
        | "description"
        | "currency"
        | "unitAmount"
        | "availability"
        | "sortOrder"
        | "libraryProductId"
      >
    >
  },
  now: number
): ReadonlyArray<PublicOffer> =>
  offers
    .filter((offer) => isOfferLive(offer, now))
    .toSorted(
      (a, b) =>
        // Infinity - Infinity is NaN, which falls through to the name.
        (a.validTo ?? Infinity) - (b.validTo ?? Infinity) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    )
    .map((offer) => ({
      id: offer.id,
      name: offer.name,
      validFrom: offer.validFrom,
      validTo: offer.validTo,
      sections: sections
        .filter((section) => section.offerId === offer.id)
        .toSorted(bySortOrder)
        .map((section) => ({
          id: section.id,
          name: section.name,
          lines: lines
            .filter(
              (line) =>
                line.offerSectionId === section.id &&
                line.availability !== "hidden"
            )
            .toSorted(bySortOrder)
            .map((line) => ({
              id: line.id,
              name: line.name,
              description: line.description,
              currency: line.currency,
              unitAmount: line.unitAmount,
              soldOut: line.availability === "soldOut",
              libraryProductId: line.libraryProductId,
            })),
        }))
        .filter((section) => section.lines.length > 0),
    }))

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
