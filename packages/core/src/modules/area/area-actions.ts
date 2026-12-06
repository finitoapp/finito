import {
  type InsertValues,
  ok,
  sqliteTrue,
  type Task,
  type UpdateValues,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  getNextSortOrder,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
} from "../shared/schema.ts"
import { unassignTableRows } from "../table/table-actions.ts"
import { tablesByAreaIdQuery } from "../table/table-queries.ts"
import type { AreaElement } from "./area.ts"
import { areaElementsQuery, lastAreaSortOrderQuery } from "./area-queries.ts"
import type { AreaElementId, AreaId } from "./area-types.ts"

/** A new area's room, 20 × 14 cells (10 × 7 m; catalog/0014). */
export const defaultAreaRoom = {
  planWidth: PositiveInteger(20),
  planHeight: PositiveInteger(14),
} as const

/** An area appended after the last one, its room `defaultAreaRoom` unless given. */
export const createAreaAtEnd =
  ({
    name,
    planWidth = defaultAreaRoom.planWidth,
    planHeight = defaultAreaRoom.planHeight,
  }: {
    readonly name: NonEmptyString255
    readonly planWidth?: PositiveInteger
    readonly planHeight?: PositiveInteger
  }): Task<AreaId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const [last] = await evolu.loadQuery(lastAreaSortOrderQuery)
    const { id } = await runMutationWithCompletion((options) =>
      evolu.insert(
        "area",
        { name, sortOrder: getNextSortOrder(last), planWidth, planHeight },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }

/**
 * Writes only the fields given. A smaller room keeps the tables it leaves
 * outside where they are, which the plan's checks then report
 * (`checkAreaPlan`).
 */
export const updateArea =
  (values: {
    readonly id: AreaId
    readonly name?: NonEmptyString255
    readonly planWidth?: PositiveInteger
    readonly planHeight?: PositiveInteger
  }): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      evolu.update("area", removeUndefinedValues(values), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok()
  }

/**
 * Deletes the area and its elements and keeps its tables, out of any area
 * and off any plan (catalog/0013), all in one batch.
 */
export const deleteArea =
  (id: AreaId): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const [tables, elements] = await Promise.all([
      evolu.loadQuery(tablesByAreaIdQuery(id)),
      evolu.loadQuery(areaElementsQuery(id)),
    ])

    await runMutationWithCompletion((options) => {
      const write = { ...options, owner: evoluOwner }
      evolu.update("area", { id, isDeleted: sqliteTrue }, write)
      for (const element of elements) {
        evolu.update(
          "areaElement",
          { id: element.id, isDeleted: sqliteTrue },
          write
        )
      }
      unassignTableRows(
        evolu,
        tables.map((table) => table.id),
        write
      )
    })
    return ok()
  }

/** Gives the areas the order of `ids`, numbered from 0, in one batch. */
export const reorderAreas =
  (ids: ReadonlyArray<AreaId>): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (ids.length === 0) return ok()

    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) => {
      ids.forEach((id, index) => {
        evolu.update(
          "area",
          { id, sortOrder: NonNegativeInteger(index) },
          { ...options, owner: evoluOwner }
        )
      })
    })
    return ok()
  }

export const createAreaElement =
  (
    input: InsertValues<AreaElement>
  ): Task<AreaElementId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const { id } = await runMutationWithCompletion((options) =>
      evolu.insert("areaElement", removeUndefinedValues(input), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok(id)
  }

/** Writes only the fields given. */
export const updateAreaElement =
  (
    input: UpdateValues<AreaElement>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      evolu.update("areaElement", removeUndefinedValues(input), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok()
  }

export const deleteAreaElement =
  (id: AreaElementId): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      evolu.update(
        "areaElement",
        { id, isDeleted: sqliteTrue },
        { ...options, owner: evoluOwner }
      )
    )
    return ok()
  }
