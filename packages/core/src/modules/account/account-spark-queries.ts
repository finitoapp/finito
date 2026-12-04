import type { KyselyNotNull } from "@evolu/common"
import { sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { AccountId } from "./account-types.ts"

export const activeSparkAccountsQuery = createQuery((db) =>
  db
    .selectFrom("account")
    .innerJoin("accountSpark", "accountSpark.id", "account.id")
    .select(["account.id", "accountSpark.secret"])
    .where("account.kind", "=", "spark")
    .where("account.isDeleted", "is not", sqliteTrue)
    .where("accountSpark.isDeleted", "is not", sqliteTrue)
    .where("account.id", "is not", null)
    .where("accountSpark.secret", "is not", null)
    .$narrowType<{
      id: KyselyNotNull
      secret: KyselyNotNull
    }>()
)

/**
 * The one active Spark account behind an id, with its wallet secret.
 *
 * Callers that need a single account use this rather than filtering
 * `activeSparkAccountsQuery` in JS: that loads every Spark account's secret to
 * discard all but one, and `account` is keyed `(ownerId, id)`, so asking by id
 * is a primary-key lookup.
 */
export const activeSparkAccountByIdQuery = cacheQuery((accountId: AccountId) =>
  createQuery((db) =>
    db
      .selectFrom("account")
      .innerJoin("accountSpark", "accountSpark.id", "account.id")
      .select(["account.id", "accountSpark.secret"])
      .where("account.id", "=", accountId)
      .where("account.kind", "=", "spark")
      .where("account.isDeleted", "is not", sqliteTrue)
      .where("accountSpark.isDeleted", "is not", sqliteTrue)
      .where("accountSpark.secret", "is not", null)
      .$narrowType<{
        id: KyselyNotNull
        secret: KyselyNotNull
      }>()
  )
)

export const sparkAccountSyncPointerByAccountIdQuery = cacheQuery(
  (accountId: AccountId) =>
    createQuery((db) =>
      db
        .selectFrom("sparkAccountSyncPointer")
        .select(["id", "lastSyncedAt"])
        .where("id", "=", accountId)
        .where("lastSyncedAt", "is not", null)
        .where("isDeleted", "is not", sqliteTrue)
        .$narrowType<{
          lastSyncedAt: KyselyNotNull
        }>()
    )
)
