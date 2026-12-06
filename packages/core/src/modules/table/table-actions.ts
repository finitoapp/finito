import {
  err,
  type InsertValues,
  type MutationOptions,
  ok,
  sqliteTrue,
  type Task,
  type UpdateValues,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { openBillsByTableIdQuery } from "../bill/bill-queries.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  getNextSortOrder,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { NonNegativeInteger } from "../shared/schema.ts"
import type { Table, TableRow } from "./table.ts"
import { lastTableSortOrderQuery, tablesQuery } from "./table-queries.ts"
import type { TableId } from "./table-types.ts"
import { completeTableUpdate, generateTableCode } from "./table-utils.ts"

export const createTable =
  (
    input: InsertValues<Table>
  ): Task<TableId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    const { id } = await runMutationWithCompletion((options) =>
      run.deps.evolu.insert("table", removeUndefinedValues(input), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok(id)
  }

/**
 * Creates a table appended after the current last one, deriving `sortOrder`
 * from the highest existing value and generating its `code` instead of
 * taking either as input; `reorderTables` moves it from there.
 */
export const createTableAtEnd =
  (
    input: Omit<InsertValues<Table>, "sortOrder" | "code">
  ): Task<TableId, never, EvoluOwnerDep & EvoluDep> =>
  async (run) => {
    const [last] = await run.deps.evolu.loadQuery(lastTableSortOrderQuery)

    return ok(
      await run.ok(
        createTable({
          ...input,
          sortOrder: getNextSortOrder(last),
          code: generateTableCode(),
        })
      )
    )
  }

/** Writes the fields given, with what they imply (`completeTableUpdate`). */
export const updateTable =
  (
    input: UpdateValues<Table>
  ): Task<TableId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      updateTableRows(evolu, [input], { ...options, owner: evoluOwner })
    )
    return ok(input.id)
  }

const updateTableRows = (
  evolu: EvoluDep["evolu"],
  updates: ReadonlyArray<UpdateValues<Table>>,
  options: MutationOptions
): void => {
  for (const values of updates) {
    evolu.update(
      "table",
      removeUndefinedValues(completeTableUpdate(values)),
      options
    )
  }
}

/**
 * Writes several tables in one batch, each only the fields it gives with what
 * they imply (`completeTableUpdate`), so no device sees half of one change:
 * the plan editor commits a drag, an align,
 * a distribute or a turn of the selected tables this way (`areaId`,
 * `planX`/`planY`, `planW`/`planH`; catalog/0014), and numbering their new
 * names (catalog/0015).
 */
export const updateTables =
  (
    updates: ReadonlyArray<UpdateValues<Table>>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (updates.length === 0) return ok()

    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      updateTableRows(evolu, updates, { ...options, owner: evoluOwner })
    )
    return ok()
  }

/** Gives the tables the order of `ids`, numbered from 0, in one batch. */
export const reorderTables = (
  ids: ReadonlyArray<TableId>
): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  updateTables(
    ids.map((id, index) => ({ id, sortOrder: NonNegativeInteger(index) }))
  )

/**
 * Takes tables out of their area, and so off its plan (`completeTableUpdate`),
 * inside the caller's batch: the table half of `deleteArea` (catalog/0013).
 * Shape and size stay, so a table placed again keeps them.
 */
export const unassignTableRows = (
  evolu: EvoluDep["evolu"],
  ids: ReadonlyArray<TableId>,
  options: MutationOptions
): void =>
  updateTableRows(
    evolu,
    ids.map((id) => ({ id, areaId: null })),
    options
  )

const createTableHasOpenBillsError = defineError("TableHasOpenBills")<{
  readonly id: TableId
  readonly openBillCount: number
}>()
export type TableHasOpenBillsError = ReturnType<
  typeof createTableHasOpenBillsError
>

/**
 * Soft-deletes a table, refusing while an open bill is still assigned to it.
 * The POS floor view lists non-deleted tables plus the bills with no table
 * at all, so deleting an occupied table would strand its bill with no tile
 * to reach it from. Staff has to close the bill or move it to another table
 * first — the bill is money, the table is only where it sits.
 */
export const deleteTable =
  (
    id: TableId
  ): Task<TableId, TableHasOpenBillsError, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    const openBills = await run.deps.evolu.loadQuery(
      openBillsByTableIdQuery(id)
    )
    if (openBills.length > 0) {
      return err(
        createTableHasOpenBillsError({ id, openBillCount: openBills.length })
      )
    }

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "table",
        { id, isDeleted: sqliteTrue },
        {
          ...options,
          owner: evoluOwner,
        }
      )
    )
    return ok(id)
  }

export const listTables =
  (): Task<ReadonlyArray<TableRow>, never, EvoluDep> => async (run) =>
    ok(await run.deps.evolu.loadQuery(tablesQuery))
