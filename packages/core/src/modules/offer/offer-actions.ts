import {
  err,
  type MutationOptions,
  ok,
  type SharedOwner,
  sqliteTrue,
  type Task,
} from "@evolu/common"
import { addDays } from "date-fns"

import { defineError } from "../../error.ts"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import { isDiscountPrice } from "../catalog-item/catalog-item-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  getNextSortOrder,
  moveSortOrders,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  type Integer,
  type NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  lastOfferLineQuery,
  lastOfferSectionQuery,
  offerDetailQuery,
  offerLineSiblingsQuery,
  offerSectionSiblingsQuery,
} from "./offer-queries.ts"
import type {
  OfferId,
  OfferLineAvailability,
  OfferLineId,
  OfferSectionId,
  OfferStatus,
} from "./offer-types.ts"
import type { OfferValidity } from "./offer-utils.ts"

/*
 * The one writer of `offer`, `offerSection` and `offerLine`, and always under
 * the offer owner each action is handed (`offer-isolation.test.ts`): its
 * readonly half would reveal every value written, so only what a business
 * site may show goes in. A delete is soft and touches its own row only; the
 * queries leave out the children of a deleted parent.
 */

const createOfferNotFoundError = defineError("OfferNotFound")<{
  readonly id: OfferId
}>()
export type OfferNotFoundError = ReturnType<typeof createOfferNotFoundError>

/**
 * A new draft, with its `sections` and their lines in the order given
 * (offer/0012), discounts left out, all in one batch: a menu made from the
 * catalog's categories at once.
 */
export const createOffer =
  ({
    owner,
    name,
    validity = { validFrom: null, validTo: null },
    sections = [],
  }: {
    readonly owner: SharedOwner
    readonly name: NonEmptyString255
    /** Open on both sides when left out. */
    readonly validity?: OfferValidity
    readonly sections?: ReadonlyArray<{
      readonly name: NonEmptyString255
      readonly lines: ReadonlyArray<OfferLineSource>
    }>
  }): Task<OfferId, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const id = await runMutationWithCompletion((options) => {
      const { id: offerId } = evolu.insert(
        "offer",
        { name, status: "draft", ...validity },
        { ...options, owner }
      )
      sections.forEach((section, index) => {
        const { id: offerSectionId } = evolu.insert(
          "offerSection",
          {
            offerId,
            name: section.name,
            sortOrder: NonNegativeInteger(index),
          },
          { ...options, owner }
        )
        insertOfferLines(run.deps, options, {
          owner,
          offerSectionId,
          first: 0,
          lines: section.lines,
        })
      })
      return offerId
    })
    return ok(id)
  }

/** Writes only the fields given; a `null` bound opens that side. */
export const updateOffer =
  ({
    owner,
    ...values
  }: {
    readonly owner: SharedOwner
    readonly id: OfferId
    readonly name?: NonEmptyString255
    readonly status?: OfferStatus
    readonly validFrom?: TimestampMs | null
    readonly validTo?: TimestampMs | null
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("offer", removeUndefinedValues(values), {
        ...options,
        owner,
      })
    )
    return ok()
  }

export const deleteOffer =
  ({
    owner,
    id,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "offer",
        { id, isDeleted: sqliteTrue },
        { ...options, owner }
      )
    )
    return ok()
  }

/**
 * A new draft copy of the offer, its validity, live sections and lines with
 * new ids in the same order, written in one batch. The caller names it, as
 * the suffix telling it apart is translated copy. `shiftDays` moves each set
 * bound by that many calendar days on the device clock, keeping its time of
 * day across a DST change ("Repeat tomorrow" takes `repeatTomorrowShiftDays`,
 * offer/0010); an open bound stays open.
 */
export const duplicateOffer =
  ({
    owner,
    id,
    name,
    shiftDays = 0,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferId
    readonly name: NonEmptyString255
    readonly shiftDays?: number
  }): Task<OfferId, OfferNotFoundError, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [source] = await evolu.loadQuery(offerDetailQuery(owner.id, id))
    if (source === undefined) return err(createOfferNotFoundError({ id }))
    const shift = (bound: TimestampMs | null): TimestampMs | null =>
      bound === null ? null : TimestampMs(addDays(bound, shiftDays).getTime())

    const copyId = await runMutationWithCompletion((options) => {
      const { id: offerId } = evolu.insert(
        "offer",
        {
          name,
          status: "draft",
          validFrom: shift(source.validFrom),
          validTo: shift(source.validTo),
        },
        { ...options, owner }
      )
      for (const section of source.sections) {
        const { id: offerSectionId } = evolu.insert(
          "offerSection",
          { offerId, name: section.name, sortOrder: section.sortOrder },
          { ...options, owner }
        )
        for (const line of section.lines) {
          evolu.insert(
            "offerLine",
            {
              offerSectionId,
              catalogItemId: line.catalogItemId,
              name: line.name,
              description: line.description,
              currency: line.currency,
              unitAmount: line.unitAmount,
              availability: line.availability,
              sortOrder: line.sortOrder,
              libraryProductId: line.libraryProductId,
            },
            { ...options, owner }
          )
        }
      }
      return offerId
    })
    return ok(copyId)
  }

/**
 * What a new line is written with: a catalog item's values, copied once,
 * with its `id`, or a line typed in the editor, `id` and `libraryProductId`
 * `null` and in the account's currency (offer/0012).
 */
export interface OfferLineSource {
  readonly id: CatalogItemId | null
  readonly name: NonEmptyString255
  readonly description: NonEmptyString255 | null
  readonly currency: FiatCurrency
  readonly unitAmount: Integer
  readonly libraryProductId: NonEmptyString255 | null
}

/**
 * Inserts a line for each source that is not a discount (catalog/0002: it
 * takes money off a bill and has no place on a menu) into the caller's
 * batch, numbered from `first` in the order given.
 */
const insertOfferLines = (
  { evolu }: EvoluDep,
  options: MutationOptions,
  {
    owner,
    offerSectionId,
    first,
    lines,
  }: {
    readonly owner: SharedOwner
    readonly offerSectionId: OfferSectionId
    readonly first: number
    readonly lines: ReadonlyArray<OfferLineSource>
  }
): ReadonlyArray<OfferLineId> =>
  lines
    .filter((item) => !isDiscountPrice(item.unitAmount))
    .map(
      (item, index) =>
        evolu.insert(
          "offerLine",
          {
            offerSectionId,
            catalogItemId: item.id,
            name: item.name,
            description: item.description,
            currency: item.currency,
            unitAmount: item.unitAmount,
            availability: null,
            sortOrder: NonNegativeInteger(first + index),
            libraryProductId: item.libraryProductId,
          },
          { ...options, owner }
        ).id
    )

/**
 * A section appended after the offer's last one, with `lines` in the order
 * given, all in one batch: a catalog category added whole, or the first
 * item of a category whose section is missing (offer/0012).
 */
export const addOfferSection =
  ({
    owner,
    offerId,
    name,
    lines = [],
  }: {
    readonly owner: SharedOwner
    readonly offerId: OfferId
    readonly name: NonEmptyString255
    readonly lines?: ReadonlyArray<OfferLineSource>
  }): Task<OfferSectionId, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [last] = await evolu.loadQuery(
      lastOfferSectionQuery(owner.id, offerId)
    )
    const id = await runMutationWithCompletion((options) => {
      const { id: offerSectionId } = evolu.insert(
        "offerSection",
        { offerId, name, sortOrder: getNextSortOrder(last) },
        { ...options, owner }
      )
      insertOfferLines(run.deps, options, {
        owner,
        offerSectionId,
        first: 0,
        lines,
      })
      return offerSectionId
    })
    return ok(id)
  }

export const renameOfferSection =
  ({
    owner,
    id,
    name,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferSectionId
    readonly name: NonEmptyString255
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("offerSection", { id, name }, { ...options, owner })
    )
    return ok()
  }

export const deleteOfferSection =
  ({
    owner,
    id,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferSectionId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "offerSection",
        { id, isDeleted: sqliteTrue },
        { ...options, owner }
      )
    )
    return ok()
  }

/** One place up or down among the offer's sections; nothing at an edge. */
export const moveOfferSection =
  ({
    owner,
    id,
    direction,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferSectionId
    readonly direction: "up" | "down"
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const writes = moveSortOrders(
      await evolu.loadQuery(offerSectionSiblingsQuery(owner.id, id)),
      id,
      direction
    )
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (writes.length === 0) return ok()

    await runMutationWithCompletion((options) => {
      for (const values of writes) {
        evolu.update("offerSection", values, { ...options, owner })
      }
    })
    return ok()
  }

/**
 * Lines appended after the section's last one, in the order given and in
 * one batch, discounts left out: typed in the editor, or copied from catalog
 * items (offer/0012). A copy is made once and never re-read: the line
 * belongs to the offer from then on, its library product included
 * (offer/0005).
 */
export const addOfferLines =
  ({
    owner,
    offerSectionId,
    lines,
  }: {
    readonly owner: SharedOwner
    readonly offerSectionId: OfferSectionId
    readonly lines: ReadonlyArray<OfferLineSource>
  }): Task<ReadonlyArray<OfferLineId>, never, EvoluDep> =>
  async (run) => {
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (lines.every((line) => isDiscountPrice(line.unitAmount))) return ok([])

    const [last] = await run.deps.evolu.loadQuery(
      lastOfferLineQuery(owner.id, offerSectionId)
    )
    const ids = await runMutationWithCompletion((options) =>
      insertOfferLines(run.deps, options, {
        owner,
        offerSectionId,
        first: getNextSortOrder(last),
        lines,
      })
    )
    return ok(ids)
  }

/**
 * Writes only the fields given; a `null` availability makes it available,
 * and a `null` library product unlinks the line's picture for good
 * (offer/0005): a line is never linked to another product.
 */
export const updateOfferLine =
  ({
    owner,
    ...values
  }: {
    readonly owner: SharedOwner
    readonly id: OfferLineId
    readonly name?: NonEmptyString255
    readonly description?: NonEmptyString255 | null
    readonly unitAmount?: Integer
    readonly availability?: OfferLineAvailability | null
    readonly libraryProductId?: null
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("offerLine", removeUndefinedValues(values), {
        ...options,
        owner,
      })
    )
    return ok()
  }

export const deleteOfferLine =
  ({
    owner,
    id,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferLineId
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "offerLine",
        { id, isDeleted: sqliteTrue },
        { ...options, owner }
      )
    )
    return ok()
  }

/** One place up or down within its section; nothing at an edge. */
export const moveOfferLine =
  ({
    owner,
    id,
    direction,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferLineId
    readonly direction: "up" | "down"
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const writes = moveSortOrders(
      await evolu.loadQuery(offerLineSiblingsQuery(owner.id, id)),
      id,
      direction
    )
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (writes.length === 0) return ok()

    await runMutationWithCompletion((options) => {
      for (const values of writes) {
        evolu.update("offerLine", values, { ...options, owner })
      }
    })
    return ok()
  }
