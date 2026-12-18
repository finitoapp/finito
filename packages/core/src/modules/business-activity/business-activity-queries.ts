import type { KyselyNotNull } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { defaultBusinessActivityId } from "./business-activity-utils.ts"

/**
 * The live business activities, the default first, then by name. The
 * default is listed only once its row exists, that is once it was named.
 */
export const businessActivitiesQuery = createQuery((db) =>
  db
    .selectFrom("businessActivity")
    .select(["id", "name"])
    .where("name", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{ name: KyselyNotNull }>()
    .orderBy((eb) => eb("id", "=", defaultBusinessActivityId), "desc")
    .orderBy("name", "asc")
)

/**
 * Every business activity's name, deleted ones included, for the export:
 * a sale made before an activity was deleted still names it (catalog/0017).
 */
export const businessActivityNamesQuery = createQuery((db) =>
  db
    .selectFrom("businessActivity")
    .select(["id", "name"])
    .where("name", "is not", null)
    .$narrowType<{ name: KyselyNotNull }>()
)
