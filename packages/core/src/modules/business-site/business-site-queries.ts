import type { OwnerId } from "@evolu/common"
import { createQuery } from "../../evolu/schema.ts"
import { businessSiteId } from "./business-site-types.ts"

/** The site owner's row; always by owner, as every account's site owner shares the row id. */
export const businessSiteQuery = (siteOwnerId: OwnerId) =>
  createQuery((db) =>
    db
      .selectFrom("businessSite")
      .selectAll()
      .where("ownerId", "=", siteOwnerId)
      .where("id", "=", businessSiteId)
  )
