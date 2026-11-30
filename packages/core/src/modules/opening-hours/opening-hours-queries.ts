import type { InferRow, KyselyNotNull, OwnerId } from "@evolu/common"
import { createQuery } from "../../evolu/schema.ts"
import { openingHoursId } from "./opening-hours-types.ts"

/*
 * Every query filters by owner: the constant `openingHoursId` meets across
 * accounts in one database, and the owner is what tells them apart.
 */

/** The owner's base week and holiday country; no row until hours are saved. */
export const openingHoursQuery = (ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("openingHours")
      .selectAll()
      .where("ownerId", "=", ownerId)
      .where("id", "=", openingHoursId)
      .where("weekJson", "is not", null)
      .$narrowType<{ weekJson: KyselyNotNull }>()
  )
export type OpeningHoursQueryRow = InferRow<
  ReturnType<typeof openingHoursQuery>
>

/** The owner's seasons by start date, ended ones included. */
export const openingHoursSeasonsQuery = (ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("openingHoursSeason")
      .selectAll()
      .where("ownerId", "=", ownerId)
      .where("isDeleted", "is", null)
      .where("validFrom", "is not", null)
      .where("validTo", "is not", null)
      .where("weekJson", "is not", null)
      .$narrowType<{
        validFrom: KyselyNotNull
        validTo: KyselyNotNull
        weekJson: KyselyNotNull
      }>()
      .orderBy("validFrom")
      .orderBy("id")
  )
export type OpeningHoursSeasonQueryRow = InferRow<
  ReturnType<typeof openingHoursSeasonsQuery>
>

/** The owner's exceptions by start date, ended ones included. */
export const openingHoursExceptionsQuery = (ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("openingHoursException")
      .selectAll()
      .where("ownerId", "=", ownerId)
      .where("isDeleted", "is", null)
      .where("dateFrom", "is not", null)
      .where("dateTo", "is not", null)
      .where("intervalsJson", "is not", null)
      .$narrowType<{
        dateFrom: KyselyNotNull
        dateTo: KyselyNotNull
        intervalsJson: KyselyNotNull
      }>()
      .orderBy("dateFrom")
      .orderBy("id")
  )
export type OpeningHoursExceptionQueryRow = InferRow<
  ReturnType<typeof openingHoursExceptionsQuery>
>
