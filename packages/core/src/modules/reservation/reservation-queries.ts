import { type OwnerId, sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import type { ReservationId } from "./reservation-types.ts"

/*
 * Every query here names the reservation owner it reads
 * (`reservation-isolation.test.ts`): a row belongs to its owner and id
 * together. Rows come out raw; `decodeReservation` turns each into a
 * `Reservation`, leaving out one it cannot read.
 */

/** The live reservations overlapping `[from, to)`, by start. */
export const reservationsBetweenQuery = cacheQuery(
  (ownerId: OwnerId, from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      db
        .selectFrom("reservation")
        .selectAll()
        .where("ownerId", "=", ownerId)
        .where("isDeleted", "is not", sqliteTrue)
        .where("startAt", "<", to)
        .where("endAt", ">", from)
        .orderBy("startAt")
        .orderBy("id")
    )
)

/** One live reservation; no row when it is deleted or not there. */
export const reservationByIdQuery = cacheQuery(
  (ownerId: OwnerId, id: ReservationId) =>
    createQuery((db) =>
      db
        .selectFrom("reservation")
        .selectAll()
        .where("ownerId", "=", ownerId)
        .where("id", "=", id)
        .where("isDeleted", "is not", sqliteTrue)
    )
)

/** The live bookings waiting for approval that are not over by `now`, any day, by start. */
export const pendingReservationsQuery = cacheQuery(
  (ownerId: OwnerId, now: TimestampMs) =>
    createQuery((db) =>
      db
        .selectFrom("reservation")
        .selectAll()
        .where("ownerId", "=", ownerId)
        .where("isDeleted", "is not", sqliteTrue)
        .where("approval", "=", "pending")
        .where("endAt", ">", now)
        .orderBy("startAt")
        .orderBy("id")
    )
)
