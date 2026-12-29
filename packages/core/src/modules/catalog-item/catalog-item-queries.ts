import { type KyselyNotNull, kyselySql, sqliteTrue } from "@evolu/common"
import type { ExpressionBuilder, Kysely, SqlBool } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import { buildDiacriticInsensitiveSearchCondition } from "../../utils/sql-text-search.ts"
import { cacheQuery, sqlIdsIn } from "../shared/evolu-utils.ts"
import type { FiatCurrency } from "../shared/schema.ts"
import type { CatalogItemId, CategoryFilter } from "./catalog-item-types.ts"

/**
 * One live catalog item. Its `businessActivityId` reads `null`, the default,
 * while the activity it names is deleted (catalog/0017), so a sale
 * (`addCatalogItemToBill`) and the item's form take it for the default's
 * without a second query. Only a tombstone clears it: an activity whose row
 * has not synced yet keeps its id. Columns are listed rather than
 * `selectAll`, which would return a second `businessActivityId`.
 */
export const catalogItemByIdQuery = cacheQuery((idValue: CatalogItemId) =>
  createQuery((db) =>
    db
      .selectFrom("catalogItem")
      .leftJoin("businessActivity", (join) =>
        join
          .onRef("businessActivity.id", "=", "catalogItem.businessActivityId")
          .on("businessActivity.isDeleted", "=", sqliteTrue)
      )
      .select((eb) => [
        "catalogItem.id",
        "catalogItem.createdAt",
        "catalogItem.updatedAt",
        "catalogItem.isDeleted",
        "catalogItem.ownerId",
        "catalogItem.deviceId",
        "catalogItem.categoryId",
        "catalogItem.name",
        "catalogItem.description",
        "catalogItem.internalName",
        "catalogItem.internalDescription",
        "catalogItem.sku",
        "catalogItem.currency",
        "catalogItem.unitAmount",
        "catalogItem.unit",
        "catalogItem.unitQuantity",
        "catalogItem.customPrice",
        "catalogItem.customUnitQuantity",
        "catalogItem.customName",
        "catalogItem.sortOrder",
        "catalogItem.scanCode",
        "catalogItem.taxRateId",
        "catalogItem.libraryProductId",
        "catalogItem.keypadSortOrder",
        "catalogItem.favoriteSortOrder",
        eb
          .case()
          .when("businessActivity.id", "is", null)
          .then(eb.ref("catalogItem.businessActivityId"))
          .else(null)
          .end()
          .as("businessActivityId"),
      ])
      .where("catalogItem.id", "=", idValue)
      .where("catalogItem.name", "is not", null)
      .where("catalogItem.currency", "is not", null)
      .where("catalogItem.sortOrder", "is not", null)
      .where("catalogItem.isDeleted", "is", null)
      .$narrowType<{
        name: KyselyNotNull
        currency: KyselyNotNull
        sortOrder: KyselyNotNull
      }>()
  )
)

export const catalogItemsQuery = createQuery((db) =>
  db
    .selectFrom("catalogItem")
    .selectAll()
    .where("name", "is not", null)
    .where("currency", "is not", null)
    .where("sortOrder", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{
      name: KyselyNotNull
      currency: KyselyNotNull
      sortOrder: KyselyNotNull
    }>()
    .orderBy("sortOrder", "asc")
)

/**
 * The catalog items on the keypad (payment/0041) in the keypad's order,
 * eligible or not: `keypadTiles` judges them. Served by the
 * `catalogItem_keypadSortOrder` index.
 */
export const keypadTileItemsQuery = createQuery((db) =>
  db
    .selectFrom("catalogItem")
    .selectAll()
    .where("keypadSortOrder", "is not", null)
    .where("name", "is not", null)
    .where("currency", "is not", null)
    .where("sortOrder", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{
      keypadSortOrder: KyselyNotNull
      name: KyselyNotNull
      currency: KyselyNotNull
      sortOrder: KyselyNotNull
    }>()
    .orderBy("keypadSortOrder", "asc")
    .orderBy("sortOrder", "asc")
)

/**
 * The places of every favorite (catalog/0023), whatever its currency, for
 * the edits of `favorite-item-actions.ts`. It walks the catalog, which only
 * an edit does: the bill reads its favorites out of `catalogItemsQuery`.
 */
export const favoriteItemPlacesQuery = createQuery((db) =>
  db
    .selectFrom("catalogItem")
    .select(["id", "favoriteSortOrder"])
    .where("favoriteSortOrder", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{ favoriteSortOrder: KyselyNotNull }>()
)

/**
 * Which of these ids have a row, a deleted one included: the deterministic
 * ids of keypad tiles (`keypadTileCatalogItemId`) are written once.
 */
export const catalogItemRowIdsQuery = cacheQuery(
  (ids: ReadonlyArray<CatalogItemId>) =>
    createQuery((db) =>
      db
        .selectFrom("catalogItem")
        .select(["id", "isDeleted"])
        .where(kyselySql<SqlBool>`"id" in ${sqlIdsIn(ids)}`)
    )
)

/**
 * The highest `sortOrder` in use, for appending an item after the last one —
 * see `getNextSortOrder`. Same predicates as `catalogItemsQuery` so it names
 * the same row that query's last entry did, but one row instead of the whole
 * catalog with every column. Served by the `catalogItem_sortOrder` index.
 */
export const lastCatalogItemSortOrderQuery = createQuery((db) =>
  db
    .selectFrom("catalogItem")
    .select("sortOrder")
    .where("name", "is not", null)
    .where("currency", "is not", null)
    .where("sortOrder", "is not", null)
    .where("isDeleted", "is", null)
    .$narrowType<{
      sortOrder: KyselyNotNull
    }>()
    .orderBy("sortOrder", "desc")
    .limit(1)
)

/**
 * The distinct `categoryId` values used by any (non-deleted) catalog item,
 * for driving a category filter's chip list. A non-empty result also means
 * at least one catalog item exists at all, independent of any text/category
 * filter — cheaper than loading full rows just to check for that.
 */
export const catalogItemUsedCategoryIdsQuery = createQuery((db) =>
  db
    .selectFrom("catalogItem")
    .select("categoryId")
    .distinct()
    .where("name", "is not", null)
    .where("currency", "is not", null)
    .where("sortOrder", "is not", null)
    .where("isDeleted", "is", null)
)

type AppDb =
  Parameters<Parameters<typeof createQuery>[0]>[0] extends Pick<
    Kysely<infer Db>,
    "selectFrom"
  >
    ? Db
    : never

/** A column of the item's category, null when it has none or it is deleted. */
const liveCategory = (
  eb: ExpressionBuilder<AppDb, "catalogItem">,
  column: "sortOrder" | "id"
) =>
  eb
    .selectFrom("catalogCategory")
    .select(`catalogCategory.${column}`)
    .whereRef("catalogCategory.id", "=", "catalogItem.categoryId")
    .where("catalogCategory.isDeleted", "is", null)

/**
 * A page of catalog items, filtered in SQL (not over an already-loaded
 * result set) by free text — case- and diacritic-insensitive across `name`,
 * `internalName`, `sku`, and `scanCode` — by category, and optionally by
 * `currency` (the bill cart grid only offers items in the bill's own
 * currency). Pass `limit: pageSize + 1` and slice off the extra row to
 * detect whether more items remain without a separate count query.
 */
export const catalogItemsPageQuery = cacheQuery(
  ({
    search,
    categoryFilter,
    currency,
    catalogItemIds,
    groupByCategory = false,
    limit,
  }: {
    readonly search: string
    readonly categoryFilter: CategoryFilter
    readonly currency?: FiatCurrency
    /** Only these items, as the bill's "on the bill" filter asks for. */
    readonly catalogItemIds?: ReadonlyArray<CatalogItemId>
    /**
     * Keeps each category's items together, the categories in their own
     * order and the uncategorized last, so a list can head every group. An
     * item whose category was deleted counts as uncategorized.
     */
    readonly groupByCategory?: boolean
    readonly limit: number
  }) =>
    createQuery((db) => {
      let query = db
        .selectFrom("catalogItem")
        .selectAll()
        .where("name", "is not", null)
        .where("currency", "is not", null)
        .where("sortOrder", "is not", null)
        .where("isDeleted", "is", null)
        .$narrowType<{
          name: KyselyNotNull
          currency: KyselyNotNull
          sortOrder: KyselyNotNull
        }>()

      if (currency !== undefined) {
        query = query.where("currency", "=", currency)
      }

      const term = search.trim()
      if (term !== "") {
        query = query.where((eb) =>
          buildDiacriticInsensitiveSearchCondition(
            eb,
            ["name", "internalName", "sku", "scanCode"],
            term
          )
        )
      }

      if (categoryFilter === "uncategorized") {
        query = query.where("categoryId", "is", null)
      } else if (categoryFilter !== "all") {
        query = query.where("categoryId", "=", categoryFilter)
      }

      if (catalogItemIds !== undefined) {
        // `in ()` is not valid SQL; an id is never null, so none match.
        query =
          catalogItemIds.length === 0
            ? query.where("id", "is", null)
            : query.where("id", "in", catalogItemIds)
      }

      if (groupByCategory) {
        query = query
          .orderBy((eb) => eb(liveCategory(eb, "sortOrder"), "is", null))
          .orderBy((eb) => liveCategory(eb, "sortOrder"))
          // Two categories may share a `sortOrder`; their items still must
          // not interleave.
          .orderBy((eb) => liveCategory(eb, "id"))
      }

      return query.orderBy("sortOrder", "asc").limit(limit)
    })
)
