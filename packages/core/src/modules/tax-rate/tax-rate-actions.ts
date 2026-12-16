import { ok, sqliteFalse, sqliteTrue, type Task } from "@evolu/common"
import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import type { CountryCode } from "../legal-entity/legal-entity-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  getNextSortOrder,
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  NonEmptyString255,
  type NonEmptyString255 as NonEmptyString255Type,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  defaultTaxRatesQuery,
  lastTaxRateSortOrderQuery,
  taxRatesQuery,
} from "./tax-rate-queries.ts"
import { getTaxRateSeedForCountry } from "./tax-rate-seed-data.ts"
import type { TaxRateId, TaxRatePercentage } from "./tax-rate-types.ts"

export const createTaxRate =
  (input: {
    readonly name: NonEmptyString255Type
    readonly rate: TaxRatePercentage
    readonly isDefault: boolean
  }): Task<TaxRateId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    // The two things this write needs to know, in one round trip: where the
    // list ends, and which rate is default today. Neither wants the rates in
    // between, which is all `taxRatesQuery` would add. `currentDefaults` is
    // loaded even when the new rate is not becoming the default — it is at
    // most a row or two, and asking for it conditionally would cost a second
    // round trip in the branch that does need it.
    const [[last], currentDefaults] = await Promise.all(
      run.deps.evolu.loadQueries([
        lastTaxRateSortOrderQuery,
        defaultTaxRatesQuery,
      ])
    )
    const nextSortOrder = getNextSortOrder(last)
    const mutationOptions = { owner: evoluOwner }

    const { id } = await runMutationWithCompletion((options) => {
      const combinedOptions = { ...options, ...mutationOptions }

      if (input.isDefault) {
        for (const rate of currentDefaults) {
          run.deps.evolu.update(
            "taxRate",
            { id: rate.id, isDefault: sqliteFalse },
            combinedOptions
          )
        }
      }

      return run.deps.evolu.insert(
        "taxRate",
        removeUndefinedValues({
          name: input.name,
          rate: input.rate,
          sortOrder: nextSortOrder,
          isDefault: input.isDefault ? sqliteTrue : sqliteFalse,
          deactivatedAt: null,
        }),
        combinedOptions
      )
    })

    return ok(id)
  }

export const renameTaxRate =
  (input: {
    readonly id: TaxRateId
    readonly name: NonEmptyString255Type
  }): Task<TaxRateId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "taxRate",
        { id: input.id, name: input.name },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(input.id)
  }

/**
 * Writes the general item names of several rates in one batch, since moving
 * a general item to another rate changes two rates.
 */
export const setGeneralItemNames =
  (
    rates: ReadonlyArray<{
      readonly id: TaxRateId
      readonly names: NonEmptyString255 | ""
    }>
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    // An empty batch would never complete.
    if (rates.length === 0) return ok()

    await runMutationWithCompletion((options) => {
      for (const rate of rates) {
        run.deps.evolu.update(
          "taxRate",
          { id: rate.id, generalItemNames: rate.names },
          { ...options, owner: evoluOwner }
        )
      }
    })
    return ok()
  }

/**
 * Sets exactly one tax rate as default, unsetting any other row's
 * `isDefault` in the same batch. Pass `null` to clear the default so no tax
 * rate is default.
 */
export const setDefaultTaxRate =
  (
    id: TaxRateId | null
  ): Task<TaxRateId | null, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    const existing = await run.deps.evolu.loadQuery(taxRatesQuery)

    await runMutationWithCompletion((options) => {
      const mutationOptions = { ...options, owner: evoluOwner }

      for (const rate of existing) {
        const shouldBeDefault = rate.id === id
        if ((rate.isDefault === sqliteTrue) === shouldBeDefault) continue

        run.deps.evolu.update(
          "taxRate",
          {
            id: rate.id,
            isDefault: shouldBeDefault ? sqliteTrue : sqliteFalse,
          },
          mutationOptions
        )
      }
    })

    return ok(id)
  }

export const archiveTaxRate =
  (id: TaxRateId): Task<TaxRateId, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "taxRate",
        {
          id,
          deactivatedAt: TimestampMs(run.deps.date.now().getTime()),
          isDefault: sqliteFalse,
        },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }

export const activateTaxRate =
  (id: TaxRateId): Task<TaxRateId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps

    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "taxRate",
        { id, deactivatedAt: null },
        { ...options, owner: evoluOwner }
      )
    )
    return ok(id)
  }

/**
 * Seeds the country-appropriate preset tax rates. Called once, from
 * onboarding, regardless of the tenant's VAT-payer status — rates exist
 * independently of whether any catalog item currently uses them.
 */
export const seedTaxRatesForCountry =
  (
    country: CountryCode | null
  ): Task<ReadonlyArray<TaxRateId>, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    const seeds = getTaxRateSeedForCountry(country)
    if (seeds.length === 0) return ok([])

    const ids = await runMutationWithCompletion((options) => {
      const mutationOptions = { ...options, owner: evoluOwner }

      return seeds.map(
        (seed, index) =>
          run.deps.evolu.insert(
            "taxRate",
            removeUndefinedValues({
              name: NonEmptyString255(seed.name),
              rate: seed.rate,
              sortOrder: NonNegativeInteger(index),
              isDefault: seed.isDefault ? sqliteTrue : sqliteFalse,
              deactivatedAt: null,
            }),
            mutationOptions
          ).id
      )
    })

    return ok(ids)
  }
