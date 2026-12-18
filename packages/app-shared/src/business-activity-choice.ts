import { ok, type Task } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { EvoluOwnerDep } from "@payky/core/deps"
import {
  type BusinessActivityNameTakenError,
  type BusinessActivityNotFoundError,
  findOrCreateBusinessActivity,
} from "@payky/core/modules/business-activity/business-activity-actions"
import type { BusinessActivityId } from "@payky/core/modules/business-activity/business-activity-types"
import { defaultBusinessActivityId } from "@payky/core/modules/business-activity/business-activity-utils"
import { sameCategoryName } from "@payky/core/modules/catalog-category/catalog-category-utils"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/**
 * What an item's business activity combobox holds (catalog/0017): the
 * default, one that exists, or a typed name that becomes a business
 * activity when the item is saved (`resolveBusinessActivityChoice`).
 */
export type BusinessActivityChoice =
  | { readonly kind: "default" }
  | { readonly kind: "existing"; readonly id: BusinessActivityId }
  | { readonly kind: "new"; readonly name: NonEmptyString255 }

interface BusinessActivity {
  readonly id: BusinessActivityId
  readonly name: string
}

/** One row of the combobox: `key` is unique and stable across renders. */
export interface BusinessActivityOption {
  readonly key: string
  /** What the row reads and what the field shows once it is chosen. */
  readonly label: string
  readonly choice: BusinessActivityChoice
  /** The default's row, which the combobox marks as such. */
  readonly isDefault: boolean
}

const defaultChoice: BusinessActivityChoice = { kind: "default" }

/**
 * The choice an item's stored `businessActivityId` stands for: `null` is
 * the default, and so is the default's fixed id, should one be stored.
 */
export const businessActivityChoiceOf = (
  id: BusinessActivityId | null
): BusinessActivityChoice =>
  id === null || id === defaultBusinessActivityId
    ? defaultChoice
    : { kind: "existing", id }

/** The key of the option `choice` is, to mark it as selected. */
export const businessActivityChoiceKey = (
  choice: BusinessActivityChoice
): string => {
  switch (choice.kind) {
    case "default":
      return "default"
    case "existing":
      return `activity:${choice.id}`
    case "new":
      return `new:${choice.name}`
  }
}

/**
 * The default's name: its row's once someone named it, `defaultName` (the
 * translated "Main business activity") until then.
 */
export const defaultBusinessActivityName = (
  activities: ReadonlyArray<BusinessActivity>,
  defaultName: string
): string =>
  activities.find((activity) => activity.id === defaultBusinessActivityId)
    ?.name ?? defaultName

/**
 * The combobox's rows for what is typed, as `categoryOptions` builds a
 * category's (catalog/0017): the default first, under its name, then the
 * other business activities in their order, each kept while its name
 * contains the query, case and diacritics aside; last, with a query, a row
 * adding the typed name unless one of them, the default included, already
 * spells it. A typed name still waiting to be saved stays a row of its own.
 */
export const businessActivityOptions = ({
  activities,
  query,
  selected,
  defaultName,
  addLabel,
}: {
  readonly activities: ReadonlyArray<BusinessActivity>
  readonly query: string
  readonly selected: BusinessActivityChoice
  /** The translated name of a default nobody named yet. */
  readonly defaultName: string
  /** The label of the row adding `name`, "Add “{name}”". */
  readonly addLabel: (name: string) => string
}): ReadonlyArray<BusinessActivityOption> => {
  const term = foldDiacritics(query.trim())
  const named: ReadonlyArray<BusinessActivityOption> = [
    {
      key: "default",
      label: defaultBusinessActivityName(activities, defaultName),
      choice: defaultChoice,
      isDefault: true,
    },
    ...activities
      .filter((activity) => activity.id !== defaultBusinessActivityId)
      .map(
        (activity): BusinessActivityOption => ({
          key: `activity:${activity.id}`,
          label: activity.name,
          choice: { kind: "existing", id: activity.id },
          isDefault: false,
        })
      ),
    ...(selected.kind === "new"
      ? [
          {
            key: businessActivityChoiceKey(selected),
            label: selected.name,
            choice: selected,
            isDefault: false,
          },
        ]
      : []),
  ]
  const matching = named.filter((option) =>
    foldDiacritics(option.label).includes(term)
  )
  if (term === "") return matching

  const name = NonEmptyString255Schema.safeParse(query.trim())
  const taken =
    !name.success ||
    named.some((option) => sameCategoryName(option.label, query))
  return taken
    ? matching
    : [
        ...matching,
        {
          key: `add:${name.data}`,
          label: addLabel(name.data),
          choice: { kind: "new", name: name.data },
          isDefault: false,
        },
      ]
}

/**
 * The text the field shows for `choice`: the business activity's name, the
 * typed name, or the default's; one not among `activities` (deleted, or not
 * synced yet) reads as the default.
 */
export const businessActivityChoiceLabel = ({
  choice,
  activities,
  defaultName,
}: {
  readonly choice: BusinessActivityChoice
  readonly activities: ReadonlyArray<BusinessActivity>
  readonly defaultName: string
}): string => {
  const fallback = defaultBusinessActivityName(activities, defaultName)
  switch (choice.kind) {
    case "default":
      return fallback
    case "existing":
      return (
        activities.find((activity) => activity.id === choice.id)?.name ??
        fallback
      )
    case "new":
      return choice.name
  }
}

/**
 * The `businessActivityId` to save for `choice`: a typed name becomes the
 * business activity spelt that way, made the first time
 * (`findOrCreateBusinessActivity`). The default is saved as `null`, never
 * as its fixed id, so one meaning has one value (catalog/0017), even when
 * the typed name turns out to be the default's.
 */
export const resolveBusinessActivityChoice =
  (
    choice: BusinessActivityChoice
  ): Task<BusinessActivityId | null, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const id =
      choice.kind === "default"
        ? null
        : choice.kind === "existing"
          ? choice.id
          : await run.ok(findOrCreateBusinessActivity(choice.name))
    return ok(id === defaultBusinessActivityId ? null : id)
  }

/** The message for a rename `renameBusinessActivity` refuses (catalog/0017). */
export const renameBusinessActivityErrorKeys = {
  BusinessActivityNameTaken: "catalog.businessActivity.form.name.taken",
  BusinessActivityNotFound: "catalog.businessActivity.form.notFound",
} satisfies Record<
  (BusinessActivityNameTakenError | BusinessActivityNotFoundError)["type"],
  TranslationKey
>
