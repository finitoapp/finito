import {
  type Brand,
  createId,
  createRandomBytes,
  type Id,
  kyselySql,
  type MutationOptions,
  type TypeName,
} from "@evolu/common"
import type { ConditionalExcept } from "type-fest"
import {
  NonNegativeInteger,
  type NonNegativeInteger as NonNegativeIntegerType,
} from "./schema.ts"

interface MutationCompletion {
  readonly options: MutationOptions
  readonly promise: Promise<void>
}

const createMutationCompletion = (): MutationCompletion => {
  const completed = Promise.withResolvers<void>()

  return {
    options: {
      onComplete: completed.resolve,
    },
    promise: completed.promise,
  }
}

/**
 * Runs `mutate` as one Evolu mutation batch and resolves once that batch has
 * actually been applied, so follow-up work can read the written rows back.
 *
 * `mutate` must perform at least one mutation: the `onComplete` it is handed
 * is only ever invoked by Evolu applying a mutation, so a callback that ends
 * up writing nothing leaves the returned promise pending forever. Callers
 * whose batch can legitimately be empty must skip it themselves — see
 * `appendBillLines` and `splitBill`.
 */
export const runMutationWithCompletion = async <TResult>(
  mutate: (options: MutationOptions) => TResult
): Promise<TResult> => {
  const completed = createMutationCompletion()
  const result = mutate(completed.options)

  await completed.promise

  return result
}

export const removeUndefinedValues = <const TData extends object>(
  data: { [key in keyof TData]: TData[key] | undefined }
): ConditionalExcept<TData, undefined> => {
  const values = { ...data } as Record<string, unknown>
  for (const key of Object.keys(values)) {
    if (values[key] === undefined) {
      delete values[key]
    }
  }
  return values as ConditionalExcept<TData, undefined>
}

/**
 * Derives the `sortOrder` for a row appended after the current last one;
 * `moveSortOrders` moves it from there.
 *
 * Takes the highest existing row, or `undefined` for an empty table — callers
 * ask for exactly that row (`last*SortOrderQuery`) rather than reading every
 * row to keep the last. `createTaxRate` is the exception: it needs the full
 * list anyway to unset the previous default, so it passes `existing.at(-1)`.
 */
export const getNextSortOrder = (
  last: { readonly sortOrder: NonNegativeIntegerType } | undefined
): NonNegativeIntegerType => NonNegativeInteger((last?.sortOrder ?? -1) + 1)

/**
 * The `sortOrder` writes that move row `id` one place up or down among its
 * siblings, given in order: none at an edge or for a row not among them. The
 * siblings are renumbered from 0 with the two swapped and only the changed
 * ones are written, which is the two in the usual case; a plain swap of the
 * two values would keep a tie that two devices appending at once left.
 */
export const moveSortOrders = <Id extends string>(
  siblings: ReadonlyArray<{
    readonly id: Id
    readonly sortOrder: NonNegativeIntegerType
  }>,
  id: Id,
  direction: "up" | "down"
): ReadonlyArray<{
  readonly id: Id
  readonly sortOrder: NonNegativeIntegerType
}> => {
  const index = siblings.findIndex((row) => row.id === id)
  const target = direction === "up" ? index - 1 : index + 1
  const moved = siblings[index]
  const neighbour = siblings[target]
  if (moved === undefined || neighbour === undefined) return []

  return siblings
    .with(index, neighbour)
    .with(target, moved)
    .flatMap((row, sortOrder) =>
      row.sortOrder === sortOrder
        ? []
        : [{ id: row.id, sortOrder: NonNegativeInteger(sortOrder) }]
    )
}

const randomBytes = createRandomBytes()

/**
 * Mints a branded Evolu row id for any table — pass the row's type name,
 * as in `createRowId<"Payment">()`.
 *
 * Named for the row, not the table, because this app has a `table` domain
 * module (restaurant tables) with its own `TableId`. A `createRowId` here
 * would read as "make a TableId", which is the one thing every caller of
 * this does *not* do.
 */
export const createRowId = <Entity extends TypeName>(): Id & Brand<Entity> =>
  createId<never>({ randomBytes }) as Id & Brand<Entity>

/**
 * A list of ids for `in`, bound as one JSON value: one query string for any
 * number of ids, which SQLite seeks one by one.
 */
export const sqlIdsIn = (ids: ReadonlyArray<string>) =>
  kyselySql`(select "value" from json_each(${JSON.stringify(ids)}))`

/** How many argument lists each cached query factory remembers. */
const queryCacheSize = 32

/**
 * A query factory that builds each argument list's query once. Kysely compiles
 * a query on every call, which a component does on every render and a
 * screen's preload again: the Activity list's page query took ~50 ms of
 * Hermes on a PAX A920Pro, and a payment detail's queries ~230 ms per open.
 * The query is a string, so the cached one is the same query Evolu already
 * holds. Arguments are keyed by their JSON, which every factory's ids,
 * numbers, strings, arrays and plain objects survive; the least recently
 * used list is dropped past `queryCacheSize`.
 */
export const cacheQuery = <TArgs extends ReadonlyArray<unknown>, TQuery>(
  create: (...args: TArgs) => TQuery
): ((...args: TArgs) => TQuery) => {
  const cache = new Map<string, TQuery>()
  return (...args) => {
    const key = JSON.stringify(args)
    const cached = cache.get(key)
    if (cached !== undefined) {
      cache.delete(key)
      cache.set(key, cached)
      return cached
    }
    const query = create(...args)
    cache.set(key, query)
    if (cache.size > queryCacheSize) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    return query
  }
}
