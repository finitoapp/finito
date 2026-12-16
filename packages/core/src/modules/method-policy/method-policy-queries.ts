import { type InferRow, type KyselyNotNull, sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { MethodPolicySubject } from "./method-policy-types.ts"

/** Every change of one subject's policies, oldest first; a handful of rows. */
export const methodPolicyChangesQuery = cacheQuery(
  (subject: MethodPolicySubject) =>
    createQuery((db) =>
      db
        .selectFrom("methodPolicyChange")
        .select(["id", "methodGroup", "policy", "effectiveFrom"])
        .where("subject", "=", subject)
        .where("isDeleted", "is not", sqliteTrue)
        .where("methodGroup", "is not", null)
        .where("policy", "is not", null)
        .where("effectiveFrom", "is not", null)
        .orderBy("effectiveFrom")
        .orderBy("id")
        .$narrowType<{
          methodGroup: KyselyNotNull
          policy: KyselyNotNull
          effectiveFrom: KyselyNotNull
        }>()
    )
)

export type MethodPolicyChangeRow = InferRow<
  ReturnType<typeof methodPolicyChangesQuery>
>
