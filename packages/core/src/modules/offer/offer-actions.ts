import { err, ok, type SharedOwner, sqliteTrue, type Task } from "@evolu/common"

import { defineError } from "../../error.ts"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  getNextSortOrder,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type FiatCurrency,
  type Integer,
  type NonEmptyString255,
  NonNegativeInteger,
  type TimestampMs,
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
import { moveSortOrders } from "./offer-utils.ts"

/*
 * The one writer of `offer`, `offerSection` and `offerLine`, and always under
 * the offer owner each action is handed (`offer-isolation.test.ts`): its
 * readonly half reveals every value written, so only what the business site
 * may show goes in. A delete is soft and touches its own row only; the
 * queries and `toPublicOffers` leave out the children of a deleted parent.
 */

const createOfferNotFoundError = defineError("OfferNotFound")<{
  readonly id: OfferId
}>()
export type OfferNotFoundError = ReturnType<typeof createOfferNotFoundError>

/** A new draft with no validity. */
export const createOffer =
  ({
    owner,
    name,
  }: {
    readonly owner: SharedOwner
    readonly name: NonEmptyString255
  }): Task<OfferId, never, EvoluDep> =>
  async (run) => {
    const { id } = await runMutationWithCompletion((options) =>
      run.deps.evolu.insert(
        "offer",
        { name, status: "draft", validFrom: null, validTo: null },
        { ...options, owner }
      )
    )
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
 * the suffix telling it apart is translated copy.
 */
export const duplicateOffer =
  ({
    owner,
    id,
    name,
  }: {
    readonly owner: SharedOwner
    readonly id: OfferId
    readonly name: NonEmptyString255
  }): Task<OfferId, OfferNotFoundError, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [source] = await evolu.loadQuery(offerDetailQuery(owner.id, id))
    if (source === undefined) return err(createOfferNotFoundError({ id }))

    const copyId = await runMutationWithCompletion((options) => {
      const { id: offerId } = evolu.insert(
        "offer",
        {
          name,
          status: "draft",
          validFrom: source.validFrom,
          validTo: source.validTo,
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

/** A section appended after the offer's last one. */
export const addOfferSection =
  ({
    owner,
    offerId,
    name,
  }: {
    readonly owner: SharedOwner
    readonly offerId: OfferId
    readonly name: NonEmptyString255
  }): Task<OfferSectionId, never, EvoluDep> =>
  async (run) => {
    const [last] = await run.deps.evolu.loadQuery(
      lastOfferSectionQuery(owner.id, offerId)
    )
    const { id } = await runMutationWithCompletion((options) =>
      run.deps.evolu.insert(
        "offerSection",
        { offerId, name, sortOrder: getNextSortOrder(last) },
        { ...options, owner }
      )
    )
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
 * Copies catalog items into lines appended after the section's last one, in
 * the order given and in one batch. The copy is made once and never re-read:
 * the line belongs to the offer from then on, its library product included
 * (offer/0005).
 */
export const addOfferLines =
  ({
    owner,
    offerSectionId,
    catalogItems,
  }: {
    readonly owner: SharedOwner
    readonly offerSectionId: OfferSectionId
    readonly catalogItems: ReadonlyArray<{
      readonly id: CatalogItemId
      readonly name: NonEmptyString255
      readonly description: NonEmptyString255 | null
      readonly currency: FiatCurrency
      readonly unitAmount: Integer
      readonly libraryProductId: NonEmptyString255 | null
    }>
  }): Task<ReadonlyArray<OfferLineId>, never, EvoluDep> =>
  async (run) => {
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (catalogItems.length === 0) return ok([])

    const { evolu } = run.deps
    const [last] = await evolu.loadQuery(
      lastOfferLineQuery(owner.id, offerSectionId)
    )
    const first = getNextSortOrder(last)
    const ids = await runMutationWithCompletion((options) =>
      catalogItems.map(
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
