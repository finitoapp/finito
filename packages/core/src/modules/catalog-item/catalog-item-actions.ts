import {
  type InsertValues,
  type MutationOptions,
  ok,
  type Result,
  sqliteTrue,
  type Task,
  type UpdateValues,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import {
  type NewCatalogCategory,
  planCatalogCategoriesByName,
  upsertNewCatalogCategories,
} from "../catalog-category/catalog-category-actions.ts"
import { legalEntityQuery } from "../legal-entity/legal-entity-queries.ts"
import {
  asksForVatRates,
  isVatPayer,
} from "../legal-entity/legal-entity-utils.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  getNextSortOrder,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { getFirstOr } from "../shared/result.ts"
import { type FiatCurrency, NonNegativeInteger } from "../shared/schema.ts"
import { activeTaxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import { findActiveTaxRateByPercentage } from "../tax-rate/tax-rate-utils.ts"
import type { CatalogItem } from "./catalog-item.ts"
import {
  catalogItemByIdQuery,
  lastCatalogItemSortOrderQuery,
} from "./catalog-item-queries.ts"
import type { CatalogItemId, StarterItem } from "./catalog-item-types.ts"
import {
  type CatalogItemPricingError,
  validateCatalogItemPricing,
  validateUnitQuantity,
} from "./catalog-item-utils.ts"

/** A catalog item that is not there, for whoever looked it up. */
export const createCatalogItemNotFoundError = defineError(
  "CatalogItemNotFound"
)<{
  readonly id: CatalogItemId
}>()
export type CatalogItemNotFoundError = ReturnType<
  typeof createCatalogItemNotFoundError
>

/** Only the catalog item's own columns, without the undefined ones. */
const catalogItemInsertValues = (input: InsertValues<CatalogItem>) =>
  removeUndefinedValues({
    deviceId: input.deviceId,
    categoryId: input.categoryId,
    name: input.name,
    description: input.description,
    internalName: input.internalName,
    internalDescription: input.internalDescription,
    sku: input.sku,
    currency: input.currency,
    unitAmount: input.unitAmount,
    unit: input.unit,
    unitQuantity: input.unitQuantity,
    customPrice: input.customPrice,
    customUnitQuantity: input.customUnitQuantity,
    customName: input.customName,
    sortOrder: input.sortOrder,
    scanCode: input.scanCode,
    taxRateId: input.taxRateId,
    libraryProductId: input.libraryProductId,
    businessActivityId: input.businessActivityId,
    keypadSortOrder: input.keypadSortOrder,
    favoriteSortOrder: input.favoriteSortOrder,
  })

interface AccountPricingRules {
  readonly vatPayer: boolean
  readonly asksForVatRates: boolean
}

const loadAccountPricingRules =
  (): Task<AccountPricingRules, never, EvoluDep> => async (run) => {
    const [[legalEntity], [settings]] = await Promise.all([
      run.deps.evolu.loadQuery(legalEntityQuery),
      run.deps.evolu.loadQuery(settingsQuery),
    ])
    return ok({
      vatPayer: isVatPayer(legalEntity),
      asksForVatRates: asksForVatRates(legalEntity, settings),
    })
  }

type UnplacedCatalogItem = Omit<InsertValues<CatalogItem>, "sortOrder">

const validateNewCatalogItem = (
  input: UnplacedCatalogItem,
  accountRules: AccountPricingRules
): Result<void, CatalogItemPricingError> => {
  const quantityResult = validateUnitQuantity({
    unit: input.unit ?? null,
    unitQuantity: input.unitQuantity ?? null,
  })
  if (!quantityResult.ok) return quantityResult

  return validateCatalogItemPricing({
    unitAmount: input.unitAmount ?? null,
    customPrice: input.customPrice ?? null,
    taxRateId: input.taxRateId ?? null,
    ...accountRules,
    originalUnitAmount: undefined,
  })
}

/**
 * Refuses a price and VAT rate that break `validateCatalogItemPricing`, so the
 * CLI keeps the rules the forms keep (catalog/0001, catalog/0002). A negative
 * `unitAmount` creates a discount.
 */
export const createCatalogItem =
  (
    input: InsertValues<CatalogItem>
  ): Task<CatalogItemId, CatalogItemPricingError, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const validated = validateNewCatalogItem(
      input,
      await run.ok(loadAccountPricingRules())
    )
    if (!validated.ok) return validated

    const { evoluOwner } = run.deps
    const { id } = await runMutationWithCompletion((options) =>
      run.deps.evolu.insert("catalogItem", catalogItemInsertValues(input), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok(id)
  }

/**
 * An update that touches the price or the VAT rate is judged by
 * `validateCatalogItemPricing` against the item it leaves behind — the
 * stored half it does not change included, and its stored price is the
 * `originalUnitAmount` whose sign the new price must keep (catalog/0002). So
 * giving a discount a VAT rate is refused as surely as turning it into an
 * item. Renaming a zero-priced item saved before its account became a VAT
 * payer is not the moment to refuse it (catalog/0001).
 */
export const updateCatalogItem =
  (
    input: UpdateValues<CatalogItem>
  ): Task<
    CatalogItemId,
    CatalogItemNotFoundError | CatalogItemPricingError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const changesPricing =
      input.unitAmount !== undefined ||
      input.customPrice !== undefined ||
      input.taxRateId !== undefined
    const changesQuantity =
      input.unit !== undefined || input.unitQuantity !== undefined
    if (changesPricing || changesQuantity) {
      const [catalogItemRows, accountRules] = await Promise.all([
        run.deps.evolu.loadQuery(catalogItemByIdQuery(input.id)),
        run.ok(loadAccountPricingRules()),
      ])
      const currentResult = getFirstOr(
        catalogItemRows,
        createCatalogItemNotFoundError({ id: input.id })
      )
      if (!currentResult.ok) return currentResult
      const current = currentResult.value
      const changed = { ...current, ...removeUndefinedValues(input) }

      if (changesQuantity) {
        const quantityResult = validateUnitQuantity(changed)
        if (!quantityResult.ok) return quantityResult
      }
      if (changesPricing) {
        const pricingResult = validateCatalogItemPricing({
          unitAmount: changed.unitAmount,
          customPrice: changed.customPrice,
          taxRateId: changed.taxRateId,
          ...accountRules,
          originalUnitAmount: current.unitAmount,
        })
        if (!pricingResult.ok) return pricingResult
      }
    }

    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update("catalogItem", removeUndefinedValues(input), {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok(input.id)
  }

/**
 * Creates a catalog item appended after the current last one, deriving
 * `sortOrder` from the highest existing value instead of taking it as input.
 * There is no reorder UI yet, so this is the only way callers assign
 * `sortOrder` when adding a new item.
 */
export const createCatalogItemAtEnd =
  (
    input: UnplacedCatalogItem
  ): Task<CatalogItemId, CatalogItemPricingError, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const [last] = await run.deps.evolu.loadQuery(lastCatalogItemSortOrderQuery)

    return run(
      createCatalogItem({
        ...input,
        sortOrder: getNextSortOrder(last),
      })
    )
  }

/** A catalog item a plan creates, its id chosen before the batch writing it. */
export interface NewCatalogItem extends InsertValues<CatalogItem> {
  readonly id: CatalogItemId
}

/**
 * Judges several new items and places them after the current last one, in
 * the order given, without writing: every item's pricing is judged first, so
 * one that breaks `validateCatalogItemPricing` refuses them all. The
 * load/compute half of `createCatalogItemsAtEnd`, for a caller folding the
 * items into its own batch through `upsertNewCatalogItems`.
 */
export const planCatalogItemsAtEnd =
  (
    inputs: ReadonlyArray<UnplacedCatalogItem>
  ): Task<ReadonlyArray<NewCatalogItem>, CatalogItemPricingError, EvoluDep> =>
  async (run) => {
    if (inputs.length === 0) return ok([])

    const [[last], accountRules] = await Promise.all([
      run.deps.evolu.loadQuery(lastCatalogItemSortOrderQuery),
      run.ok(loadAccountPricingRules()),
    ])
    for (const input of inputs) {
      const validated = validateNewCatalogItem(input, accountRules)
      if (!validated.ok) return validated
    }

    const firstSortOrder = getNextSortOrder(last)
    return ok(
      inputs.map((input, index) => ({
        ...input,
        id: createRowId<"CatalogItem">(),
        sortOrder: NonNegativeInteger(firstSortOrder + index),
      }))
    )
  }

/**
 * Writes items a `planCatalogItemsAtEnd` judged into the caller's batch: the
 * plain upsert half, as `upsertPaymentNumberRows` is `withNextPaymentNumber`'s.
 */
export const upsertNewCatalogItems = (
  evolu: EvoluDep["evolu"],
  items: ReadonlyArray<NewCatalogItem>,
  options: MutationOptions
): void => {
  for (const item of items) {
    evolu.upsert(
      "catalogItem",
      { id: item.id, ...catalogItemInsertValues(item) },
      options
    )
  }
}

/**
 * Creates several catalog items appended after the current last one, in the
 * order given and in one batch. Every item's pricing is judged first, so one
 * that breaks `validateCatalogItemPricing` refuses them all and none is
 * written.
 */
export const createCatalogItemsAtEnd =
  (
    inputs: ReadonlyArray<UnplacedCatalogItem>
  ): Task<
    ReadonlyArray<CatalogItemId>,
    CatalogItemPricingError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const planned = await run(planCatalogItemsAtEnd(inputs))
    if (!planned.ok) return planned
    const items = planned.value
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (items.length === 0) return ok([])

    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) =>
      upsertNewCatalogItems(run.deps.evolu, items, {
        ...options,
        owner: evoluOwner,
      })
    )
    return ok(items.map(({ id }) => id))
  }

/** A starter pack's priced products and the currency they are priced in. */
export interface StarterItemsInput {
  readonly items: ReadonlyArray<StarterItem>
  readonly currency: FiatCurrency
}

/** A starter pack's rows, judged and placed, nothing of them written. */
export interface StarterItemsPlan {
  readonly categories: ReadonlyArray<NewCatalogCategory>
  readonly items: ReadonlyArray<NewCatalogItem>
}

/**
 * Plans a starter pack's items after the catalog's last item, without
 * writing (onboarding/0017). Items naming one category share it: the
 * merchant's category spelling that name, else one made at the end. An
 * item's VAT becomes the account's active rate of that percentage, or none
 * when it has no such rate. Every item's pricing is judged here, so a
 * refused one stops the pack before anything of it is written. The
 * load/compute half of `createStarterItems`, for `finishOnboarding`, which
 * folds the rows into the batch of its settings row.
 */
export const planStarterItems =
  ({
    items,
    currency,
  }: StarterItemsInput): Task<
    StarterItemsPlan,
    CatalogItemPricingError,
    EvoluDep
  > =>
  async (run) => {
    if (items.length === 0) return ok({ categories: [], items: [] })

    const [taxRates, categories] = await Promise.all([
      run.deps.evolu.loadQuery(activeTaxRatesQuery),
      run.ok(
        planCatalogCategoriesByName(
          items.flatMap(({ categoryName }) =>
            categoryName === null ? [] : [categoryName]
          )
        )
      ),
    ])

    const planned = await run(
      planCatalogItemsAtEnd(
        items.map((item) => ({
          deviceId: null,
          categoryId:
            item.categoryName === null
              ? null
              : categories.idOf(item.categoryName),
          name: item.name,
          libraryProductId: item.libraryProductId,
          currency,
          unitAmount: item.unitAmount,
          taxRateId:
            item.taxRatePercentage === null
              ? null
              : (findActiveTaxRateByPercentage(
                  taxRates,
                  item.taxRatePercentage
                ) ?? null),
        }))
      )
    )
    if (!planned.ok) return planned
    return ok({ categories: categories.created, items: planned.value })
  }

/**
 * Creates a starter pack's priced products as `planStarterItems` plans
 * them, their new categories and items in one batch, so a pack lands whole
 * or not at all. Returns the new items' ids in the order given.
 */
export const createStarterItems =
  (
    input: StarterItemsInput
  ): Task<
    ReadonlyArray<CatalogItemId>,
    CatalogItemPricingError,
    EvoluDep & EvoluOwnerDep
  > =>
  async (run) => {
    const planned = await run(planStarterItems(input))
    if (!planned.ok) return planned
    const { categories, items } = planned.value
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (items.length === 0) return ok([])

    const { evoluOwner } = run.deps
    await runMutationWithCompletion((options) => {
      const ownerOptions = { ...options, owner: evoluOwner }
      upsertNewCatalogCategories(run.deps.evolu, categories, ownerOptions)
      upsertNewCatalogItems(run.deps.evolu, items, ownerOptions)
    })
    return ok(items.map(({ id }) => id))
  }

export const deleteCatalogItem =
  (id: CatalogItemId): Task<CatalogItemId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "catalogItem",
        { id, isDeleted: sqliteTrue },
        {
          ...options,
          owner: evoluOwner,
        }
      )
    )
    return ok(id)
  }
