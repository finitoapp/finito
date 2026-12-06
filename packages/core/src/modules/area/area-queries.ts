import type { KyselyNotNull } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { AreaId } from "./area-types.ts"

/** The live areas in their order; a tie two devices appending at once left reads the same everywhere. */
export const areasQuery = createQuery((db) =>
  db
    .selectFrom("area")
    .selectAll()
    .where("name", "is not", null)
    .where("sortOrder", "is not", null)
    .where("planWidth", "is not", null)
    .where("planHeight", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{
      name: KyselyNotNull
      sortOrder: KyselyNotNull
      planWidth: KyselyNotNull
      planHeight: KyselyNotNull
    }>()
    .orderBy("sortOrder", "asc")
    .orderBy("id")
)

/** The highest `sortOrder` in use, for `getNextSortOrder`; same predicates as `areasQuery`. */
export const lastAreaSortOrderQuery = createQuery((db) =>
  db
    .selectFrom("area")
    .select("sortOrder")
    .where("name", "is not", null)
    .where("sortOrder", "is not", null)
    .where("planWidth", "is not", null)
    .where("planHeight", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{ sortOrder: KyselyNotNull }>()
    .orderBy("sortOrder", "desc")
    .limit(1)
)

/** One live area; no row when it is deleted or not there. */
export const areaByIdQuery = cacheQuery((idValue: AreaId) =>
  createQuery((db) =>
    db
      .selectFrom("area")
      .selectAll()
      .where("id", "=", idValue)
      .where("name", "is not", null)
      .where("sortOrder", "is not", null)
      .where("planWidth", "is not", null)
      .where("planHeight", "is not", null)
      .where("isDeleted", "is", null)
      .$narrowType<{
        name: KyselyNotNull
        sortOrder: KyselyNotNull
        planWidth: KyselyNotNull
        planHeight: KyselyNotNull
      }>()
  )
)

/** The live elements of an area's plan, oldest first, so a later one is drawn over an earlier one. */
export const areaElementsQuery = cacheQuery((areaId: AreaId) =>
  createQuery((db) =>
    db
      .selectFrom("areaElement")
      .selectAll()
      .where("areaId", "=", areaId)
      .where("kind", "is not", null)
      .where("planX", "is not", null)
      .where("planY", "is not", null)
      .where("planW", "is not", null)
      .where("planH", "is not", null)
      .where("isDeleted", "is", null)
      .$narrowType<{
        areaId: KyselyNotNull
        kind: KyselyNotNull
        planX: KyselyNotNull
        planY: KyselyNotNull
        planW: KyselyNotNull
        planH: KyselyNotNull
      }>()
      .orderBy("createdAt")
      .orderBy("id")
  )
)
