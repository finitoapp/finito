import {
  createIdFromString,
  err,
  ok,
  sqliteTrue,
  type Task,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { sameCategoryName } from "../catalog-category/catalog-category-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import type { NonEmptyString255 } from "../shared/schema.ts"
import {
  businessActivitiesQuery,
  businessActivityNamesQuery,
} from "./business-activity-queries.ts"
import type { BusinessActivityId } from "./business-activity-types.ts"
import {
  defaultBusinessActivityFallbackName,
  defaultBusinessActivityId,
} from "./business-activity-utils.ts"

/**
 * The live business activities, the default under its fallback name and
 * under `shownDefaultName` while it has no row, so a name it goes by is
 * taken even before someone names it.
 */
const loadNamedBusinessActivities =
  (
    shownDefaultName?: string
  ): Task<
    ReadonlyArray<{ readonly id: BusinessActivityId; readonly name: string }>,
    never,
    EvoluDep
  > =>
  async (run) => {
    const rows = await run.deps.evolu.loadQuery(businessActivitiesQuery)
    if (rows.some((row) => row.id === defaultBusinessActivityId))
      return ok(rows)
    const defaultNames = [
      defaultBusinessActivityFallbackName,
      ...(shownDefaultName === undefined ? [] : [shownDefaultName]),
    ]
    return ok([
      ...defaultNames.map((name) => ({ id: defaultBusinessActivityId, name })),
      ...rows,
    ])
  }

/**
 * The id a new business activity called `name` gets: made from the name,
 * case, spaces and Unicode form aside, the same on every device, so two devices adding the same one before they
 * sync make one row. A random one when a row ever had that id, renamed or
 * deleted since, so the new one neither renames it back nor revives it.
 */
const loadNewBusinessActivityId =
  (name: string): Task<BusinessActivityId, never, EvoluDep> =>
  async (run) => {
    const id = createIdFromString<"BusinessActivity">(
      `business-activity:${name.trim().normalize("NFC").toLowerCase()}`
    )
    const everyRow = await run.deps.evolu.loadQuery(businessActivityNamesQuery)
    return ok(everyRow.some((row) => row.id === id) ? createRowId() : id)
  }

/**
 * The business activity called `name`, created when there is none yet, as
 * `findOrCreateCatalogCategory` makes a category from the name typed on the
 * item (catalog/0017). A name differing only in case or surrounding spaces is
 * the existing one.
 */
export const findOrCreateBusinessActivity =
  (
    name: NonEmptyString255
  ): Task<BusinessActivityId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const activities = await run.ok(loadNamedBusinessActivities())
    const found = activities.find((activity) =>
      sameCategoryName(activity.name, name)
    )
    if (found !== undefined) return ok(found.id)

    const id = await run.ok(loadNewBusinessActivityId(name))
    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "businessActivity",
        { id, name },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }

const createBusinessActivityNotFoundError = defineError(
  "BusinessActivityNotFound"
)<{ readonly id: BusinessActivityId }>()
export type BusinessActivityNotFoundError = ReturnType<
  typeof createBusinessActivityNotFoundError
>

const createBusinessActivityNameTakenError = defineError(
  "BusinessActivityNameTaken"
)<{ readonly id: BusinessActivityId }>()
export type BusinessActivityNameTakenError = ReturnType<
  typeof createBusinessActivityNameTakenError
>

/**
 * Renames a business activity, refusing a name another one already spells,
 * case and spaces aside, as `renameCatalogCategory` does (catalog/0017),
 * the default's included under the name the form shows it by
 * (`shownDefaultName`, translated) while it has no row, and one that is
 * no longer there (`BusinessActivityNotFound`). The default is upserted
 * under its fixed id, so a default nobody named yet gets its row here.
 */
export const renameBusinessActivity =
  ({
    id,
    name,
    shownDefaultName,
  }: {
    readonly id: BusinessActivityId
    readonly name: NonEmptyString255
    readonly shownDefaultName?: string
  }): Task<
    BusinessActivityId,
    BusinessActivityNameTakenError | BusinessActivityNotFoundError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const activities = await run.ok(
      loadNamedBusinessActivities(shownDefaultName)
    )
    // Deleted on another device while its dialog was open: a rename would
    // write a name onto its tombstone and look saved.
    if (!activities.some((activity) => activity.id === id))
      return err(createBusinessActivityNotFoundError({ id }))
    const taken = activities.find(
      (activity) => activity.id !== id && sameCategoryName(activity.name, name)
    )
    if (taken !== undefined)
      return err(createBusinessActivityNameTakenError({ id: taken.id }))

    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "businessActivity",
        { id, name },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }

/**
 * Soft-deletes a business activity, rewriting no item: every read takes an
 * item of a deleted activity for the default's (catalog/0017). The default
 * is never deleted: asked to, this writes nothing.
 */
export const deleteBusinessActivity =
  (
    id: BusinessActivityId
  ): Task<BusinessActivityId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    if (id === defaultBusinessActivityId) return ok(id)

    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "businessActivity",
        { id, isDeleted: sqliteTrue },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }
