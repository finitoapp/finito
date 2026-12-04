import {
  type InferRow,
  type KyselyNotNull,
  type OwnerId,
  sqliteTrue,
} from "@evolu/common"
import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { BusinessSiteConnectionId } from "./business-site-types.ts"

/** The account's live site connections, oldest first; the app owner's. */
export const businessSiteConnectionsQuery = cacheQuery((ownerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("businessSiteConnection")
      .selectAll()
      .where("ownerId", "=", ownerId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("url", "is not", null)
      .where("token", "is not", null)
      .where("manifestJson", "is not", null)
      .where("valuesJson", "is not", null)
      .$narrowType<{
        url: KyselyNotNull
        token: KyselyNotNull
        manifestJson: KyselyNotNull
        valuesJson: KyselyNotNull
      }>()
      .orderBy("createdAt")
      .orderBy("id")
  )
)
export type BusinessSiteConnectionQueryRow = InferRow<
  ReturnType<typeof businessSiteConnectionsQuery>
>

/** One live site connection of the account; no row once disconnected. */
export const businessSiteConnectionQuery = cacheQuery(
  (ownerId: OwnerId, id: BusinessSiteConnectionId) =>
    createQuery((db) =>
      db
        .selectFrom("businessSiteConnection")
        .selectAll()
        .where("ownerId", "=", ownerId)
        .where("id", "=", id)
        .where("isDeleted", "is not", sqliteTrue)
        .where("url", "is not", null)
        .where("token", "is not", null)
        .where("manifestJson", "is not", null)
        .where("valuesJson", "is not", null)
        .$narrowType<{
          url: KyselyNotNull
          token: KyselyNotNull
          manifestJson: KyselyNotNull
          valuesJson: KyselyNotNull
        }>()
    )
)
