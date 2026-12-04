import {
  type DateIso,
  evoluJsonArrayFrom,
  type KyselyNotNull,
  type OwnerId,
  sqliteTrue,
} from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { OfferId, OfferLineId, OfferSectionId } from "./offer-types.ts"

/*
 * Every query here names the offer owner it reads (`offer-isolation.test.ts`):
 * the app database holds the offers of whichever owners it syncs, and a row
 * belongs to its owner and id together. Sections and lines are ordered by
 * `sortOrder`, then by id, so a tie that two devices appending at once leave
 * reads the same everywhere.
 */

/**
 * The owner's live offers, newest first: a daily menu is duplicated from the
 * day before, so the one being prepared leads the list.
 */
export const offersQuery = cacheQuery((ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("offer")
      .selectAll()
      .where("ownerId", "=", ownerId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("name", "is not", null)
      .where("status", "is not", null)
      .$narrowType<{ name: KyselyNotNull; status: KyselyNotNull }>()
      .orderBy("createdAt", "desc")
      .orderBy("id")
  )
)

/**
 * One live offer with its live sections, each with its live lines, all in
 * order; no row when the offer is deleted or not there. The children of a
 * deleted section are left out with it.
 */
export const offerDetailQuery = cacheQuery(
  (ownerId: OwnerId, offerId: OfferId) =>
    createQuery((db) =>
      db
        .selectFrom("offer")
        .select([
          "offer.id",
          "offer.name",
          "offer.status",
          "offer.validFrom",
          "offer.validTo",
        ])
        .select((eb) =>
          evoluJsonArrayFrom(
            eb
              .selectFrom("offerSection")
              .select([
                "offerSection.id",
                "offerSection.name",
                "offerSection.sortOrder",
              ])
              .select((eb) =>
                evoluJsonArrayFrom(
                  eb
                    .selectFrom("offerLine")
                    .select([
                      "offerLine.id",
                      "offerLine.catalogItemId",
                      "offerLine.name",
                      "offerLine.description",
                      "offerLine.currency",
                      "offerLine.unitAmount",
                      "offerLine.availability",
                      "offerLine.sortOrder",
                      "offerLine.libraryProductId",
                    ])
                    .where("offerLine.ownerId", "=", ownerId)
                    .whereRef(
                      "offerLine.offerSectionId",
                      "=",
                      "offerSection.id"
                    )
                    .where("offerLine.isDeleted", "is not", sqliteTrue)
                    .where("offerLine.name", "is not", null)
                    .where("offerLine.currency", "is not", null)
                    .where("offerLine.unitAmount", "is not", null)
                    .where("offerLine.sortOrder", "is not", null)
                    .orderBy("offerLine.sortOrder")
                    .orderBy("offerLine.id")
                    .$narrowType<{
                      name: KyselyNotNull
                      currency: KyselyNotNull
                      unitAmount: KyselyNotNull
                      sortOrder: KyselyNotNull
                    }>()
                ).as("lines")
              )
              .where("offerSection.ownerId", "=", ownerId)
              .whereRef("offerSection.offerId", "=", "offer.id")
              .where("offerSection.isDeleted", "is not", sqliteTrue)
              .where("offerSection.name", "is not", null)
              .where("offerSection.sortOrder", "is not", null)
              .orderBy("offerSection.sortOrder")
              .orderBy("offerSection.id")
              .$narrowType<{ name: KyselyNotNull; sortOrder: KyselyNotNull }>()
          ).as("sections")
        )
        .where("offer.ownerId", "=", ownerId)
        .where("offer.id", "=", offerId)
        .where("offer.isDeleted", "is not", sqliteTrue)
        .where("offer.name", "is not", null)
        .where("offer.status", "is not", null)
        .$narrowType<{ name: KyselyNotNull; status: KyselyNotNull }>()
    )
)

/** An offer's last live section, which `addOfferSection` appends after. */
export const lastOfferSectionQuery = cacheQuery(
  (ownerId: OwnerId, offerId: OfferId) =>
    createQuery((db) =>
      db
        .selectFrom("offerSection")
        .select("sortOrder")
        .where("ownerId", "=", ownerId)
        .where("offerId", "=", offerId)
        .where("isDeleted", "is not", sqliteTrue)
        .where("sortOrder", "is not", null)
        .$narrowType<{ sortOrder: KyselyNotNull }>()
        .orderBy("sortOrder", "desc")
        .limit(1)
    )
)

/** A section's last live line, which `addOfferLines` appends after. */
export const lastOfferLineQuery = cacheQuery(
  (ownerId: OwnerId, offerSectionId: OfferSectionId) =>
    createQuery((db) =>
      db
        .selectFrom("offerLine")
        .select("sortOrder")
        .where("ownerId", "=", ownerId)
        .where("offerSectionId", "=", offerSectionId)
        .where("isDeleted", "is not", sqliteTrue)
        .where("sortOrder", "is not", null)
        .$narrowType<{ sortOrder: KyselyNotNull }>()
        .orderBy("sortOrder", "desc")
        .limit(1)
    )
)

/** The live sections of the offer holding section `id`, it included, in order. */
export const offerSectionSiblingsQuery = cacheQuery(
  (ownerId: OwnerId, id: OfferSectionId) =>
    createQuery((db) =>
      db
        .selectFrom("offerSection")
        .select(["id", "sortOrder"])
        .where("ownerId", "=", ownerId)
        .where("offerId", "in", (eb) =>
          eb
            .selectFrom("offerSection as moved")
            .select("moved.offerId")
            .where("moved.ownerId", "=", ownerId)
            .where("moved.id", "=", id)
        )
        .where("isDeleted", "is not", sqliteTrue)
        .where("sortOrder", "is not", null)
        .$narrowType<{ sortOrder: KyselyNotNull }>()
        .orderBy("sortOrder")
        .orderBy("id")
    )
)

/** The live lines of the section holding line `id`, it included, in order. */
export const offerLineSiblingsQuery = cacheQuery(
  (ownerId: OwnerId, id: OfferLineId) =>
    createQuery((db) =>
      db
        .selectFrom("offerLine")
        .select(["id", "sortOrder"])
        .where("ownerId", "=", ownerId)
        .where("offerSectionId", "in", (eb) =>
          eb
            .selectFrom("offerLine as moved")
            .select("moved.offerSectionId")
            .where("moved.ownerId", "=", ownerId)
            .where("moved.id", "=", id)
        )
        .where("isDeleted", "is not", sqliteTrue)
        .where("sortOrder", "is not", null)
        .$narrowType<{ sortOrder: KyselyNotNull }>()
        .orderBy("sortOrder")
        .orderBy("id")
    )
)

/**
 * When anything under the owner last changed: the greatest
 * `updatedAt ?? createdAt` over the three tables, deleted rows included, or
 * null with no row. One row; a business site's content version
 * (`composeSiteContent`).
 */
export const offerOwnerVersionQuery = cacheQuery((ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("offer")
      .select((eb) =>
        eb.fn
          .max(eb.fn.coalesce("updatedAt", "createdAt"))
          .$castTo<DateIso | null>()
          .as("version")
      )
      .where("ownerId", "=", ownerId)
      .unionAll((eb) =>
        eb
          .selectFrom("offerSection")
          .select((eb) =>
            eb.fn.max(eb.fn.coalesce("updatedAt", "createdAt")).as("version")
          )
          .where("ownerId", "=", ownerId)
      )
      .unionAll((eb) =>
        eb
          .selectFrom("offerLine")
          .select((eb) =>
            eb.fn.max(eb.fn.coalesce("updatedAt", "createdAt")).as("version")
          )
          .where("ownerId", "=", ownerId)
      )
      // SQLite sorts null first, so a descending order puts it last.
      .orderBy("version", "desc")
      .limit(1)
  )
)
