import { type MutationOptions, ok, sqliteTrue, type Task } from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import { getFiatCurrency } from "../app-settings/app-settings-utils.ts"
import type { BusinessActivityId } from "../business-activity/business-activity-types.ts"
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
import {
  type FiatCurrency,
  NonEmptyString255,
  NonNegativeInteger,
} from "../shared/schema.ts"
import { activeTaxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  catalogItemRowIdsQuery,
  catalogItemsQuery,
  keypadTileItemsQuery,
  lastCatalogItemSortOrderQuery,
} from "./catalog-item-queries.ts"
import type { CatalogItemId } from "./catalog-item-types.ts"
import {
  builtInKeypadTiles,
  isKeypadTileEligible,
  type KeypadTileRef,
  keypadTileCatalogItemId,
  keypadTiles,
} from "./keypad-tile-utils.ts"

/**
 * Writes a new catalog item for a tile copied from a built-in one, into
 * the caller's batch: no price, Custom price on, the default business
 * activity, so the keypad sells it at the amount typed. A current write, as
 * any edit: two devices copying the set at once write one row per tile
 * (`keypadTileCatalogItemId`) and the later write wins.
 */
const upsertKeypadTileItem = (
  evolu: EvoluDep["evolu"],
  tile: {
    readonly id: CatalogItemId
    readonly name: string
    readonly taxRateId: TaxRateId | null
    readonly currency: FiatCurrency
    readonly sortOrder: NonNegativeInteger
    readonly keypadSortOrder: NonNegativeInteger
  },
  options: MutationOptions
): void => {
  evolu.upsert(
    "catalogItem",
    {
      id: tile.id,
      deviceId: null,
      categoryId: null,
      name: NonEmptyString255(tile.name),
      currency: tile.currency,
      unitAmount: null,
      customPrice: sqliteTrue,
      sortOrder: tile.sortOrder,
      taxRateId: tile.taxRateId,
      businessActivityId: null,
      keypadSortOrder: tile.keypadSortOrder,
    },
    options
  )
}

/** The built-in tiles copied into catalog items, written by `writeKeypadTileCopies`. */
interface KeypadTileCopies {
  readonly currency: FiatCurrency
  readonly tiles: ReadonlyArray<{
    readonly id: CatalogItemId
    readonly name: string
    readonly taxRateId: TaxRateId | null
    /** Set for a new row, else the row is only put back on the keypad. */
    readonly sortOrder: NonNegativeInteger | null
  }>
}

/**
 * Plans the copy of the built-in tiles into catalog items on the keypad, in
 * their order (payment/0041). Their ids are made from the rate and the
 * name, so two devices copying them write one row each: an id whose row is
 * live only goes back on the keypad. One whose row was deleted is not
 * revived (the catalog does not undelete); an earlier copy is put back
 * instead, a live item off the keypad that can be a tile, with the same name
 * and rate, and only without one is a copy made under a random id, as a
 * business activity's name used before is (catalog/0017).
 */
const planKeypadTileCopies =
  (): Task<
    KeypadTileCopies & { readonly nextSortOrder: number },
    never,
    EvoluDep
  > =>
  async (run) => {
    const { evolu } = run.deps
    const [[legalEntity], [settings], taxRates, [last], catalogItems] =
      await Promise.all([
        evolu.loadQuery(legalEntityQuery),
        evolu.loadQuery(settingsQuery),
        evolu.loadQuery(activeTaxRatesQuery),
        evolu.loadQuery(lastCatalogItemSortOrderQuery),
        evolu.loadQuery(catalogItemsQuery),
      ])
    const currency = getFiatCurrency(settings)
    const firstSortOrder = getNextSortOrder(last)
    const tiles = builtInKeypadTiles({
      vatPayer: isVatPayer(legalEntity),
      taxRates,
    }).map((tile) => ({ ...tile, id: keypadTileCatalogItemId(tile) }))
    if (tiles.length === 0) {
      return ok({ currency, tiles: [], nextSortOrder: firstSortOrder })
    }

    const rows = await evolu.loadQuery(
      catalogItemRowIdsQuery(tiles.map(({ id }) => id))
    )
    const live = new Set(
      rows.filter((row) => row.isDeleted !== sqliteTrue).map(({ id }) => id)
    )
    const deleted = new Set(
      rows.filter((row) => row.isDeleted === sqliteTrue).map(({ id }) => id)
    )
    const eligibility = {
      asksForVatRates: asksForVatRates(legalEntity, settings),
      currency,
    }
    const reused = new Set<CatalogItemId>()
    let nextSortOrder = firstSortOrder
    const placed = tiles.map(({ name, taxRateId, id }) => {
      const insert = (insertedId: CatalogItemId) => ({
        id: insertedId,
        name,
        taxRateId,
        sortOrder: NonNegativeInteger(nextSortOrder++),
      })
      if (live.has(id)) return { id, name, taxRateId, sortOrder: null }
      if (!deleted.has(id)) return insert(id)
      const copy = catalogItems.find(
        (item) =>
          !reused.has(item.id) &&
          item.keypadSortOrder === null &&
          item.name === name &&
          item.taxRateId === taxRateId &&
          isKeypadTileEligible(item, eligibility)
      )
      if (copy === undefined) return insert(createRowId<"CatalogItem">())
      reused.add(copy.id)
      return { id: copy.id, name, taxRateId, sortOrder: null }
    })
    return ok({ currency, tiles: placed, nextSortOrder })
  }

/** Writes planned copies into the caller's batch, on the keypad in order. */
const writeKeypadTileCopies = (
  evolu: EvoluDep["evolu"],
  { currency, tiles }: KeypadTileCopies,
  options: MutationOptions
): void => {
  for (const [index, tile] of tiles.entries()) {
    const keypadSortOrder = NonNegativeInteger(index)
    if (tile.sortOrder === null) {
      evolu.update("catalogItem", { id: tile.id, keypadSortOrder }, options)
    } else {
      upsertKeypadTileItem(
        evolu,
        { ...tile, sortOrder: tile.sortOrder, currency, keypadSortOrder },
        options
      )
    }
  }
}

/**
 * What an edit of the keypad's tiles starts from (payment/0041): the
 * custom tiles' ids in the keypad's order, or, while the keypad sells the
 * built-in set, the copies that the edit writes first in its own batch,
 * whose ids follow the built-in order, so a built-in tile's place
 * (`KeypadTileRef`) names its copy.
 */
const loadKeypadTileEdit =
  (): Task<
    {
      readonly copies: KeypadTileCopies | null
      readonly ids: ReadonlyArray<CatalogItemId>
      readonly currency: FiatCurrency
      readonly nextSortOrder: number
      readonly nextKeypadSortOrder: number
    },
    never,
    EvoluDep
  > =>
  async (run) => {
    const { evolu } = run.deps
    const [[legalEntity], [settings], taxRates, items, [last]] =
      await Promise.all([
        evolu.loadQuery(legalEntityQuery),
        evolu.loadQuery(settingsQuery),
        evolu.loadQuery(activeTaxRatesQuery),
        evolu.loadQuery(keypadTileItemsQuery),
        evolu.loadQuery(lastCatalogItemSortOrderQuery),
      ])
    const currency = getFiatCurrency(settings)
    const keypad = keypadTiles({
      vatPayer: isVatPayer(legalEntity),
      asksForVatRates: asksForVatRates(legalEntity, settings),
      currency,
      taxRates,
      catalogItems: items,
    })
    if (keypad.source === "custom") {
      return ok({
        copies: null,
        ids: keypad.tiles.flatMap((tile) =>
          tile.kind === "catalogItem" ? [tile.catalogItemId] : []
        ),
        currency,
        nextSortOrder: getNextSortOrder(last),
        // After every marked item, one the keypad does not offer included.
        nextKeypadSortOrder:
          Math.max(-1, ...items.map((item) => item.keypadSortOrder)) + 1,
      })
    }
    const { nextSortOrder, ...copies } = await run.ok(planKeypadTileCopies())
    return ok({
      copies,
      ids: copies.tiles.map(({ id }) => id),
      currency,
      nextSortOrder,
      nextKeypadSortOrder: copies.tiles.length,
    })
  }

const tileId = (
  ids: ReadonlyArray<CatalogItemId>,
  copied: boolean,
  tile: KeypadTileRef
): CatalogItemId | undefined =>
  tile.kind === "catalogItem"
    ? tile.catalogItemId
    : // ponytail: a built-in place opened before another device's first edit
      // names nothing once the keypad's tiles are custom, and the edit is
      // dropped; the screen then shows the custom tiles to edit again.
      copied
      ? ids[tile.index]
      : undefined

/**
 * Adds a tile after the keypad's last one: a new catalog item with no price
 * and Custom price on, so the keypad sells it at the amount typed, in the
 * account's currency, with the rate and business activity given. While the
 * keypad sells the built-in set, the same batch copies it first, so the new
 * tile joins the tiles shown rather than hiding them. Returns its id.
 */
export const addKeypadTile =
  (tile: {
    readonly name: NonEmptyString255
    readonly taxRateId: TaxRateId | null
    readonly businessActivityId: BusinessActivityId | null
  }): Task<CatalogItemId, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const edit = await run.ok(loadKeypadTileEdit())
    const { id } = await runMutationWithCompletion((options) => {
      const ownerOptions = { ...options, owner: evoluOwner }
      if (edit.copies !== null) {
        writeKeypadTileCopies(evolu, edit.copies, ownerOptions)
      }
      return evolu.insert(
        "catalogItem",
        {
          name: tile.name,
          currency: edit.currency,
          unitAmount: null,
          customPrice: sqliteTrue,
          sortOrder: NonNegativeInteger(edit.nextSortOrder),
          taxRateId: tile.taxRateId,
          businessActivityId: tile.businessActivityId,
          keypadSortOrder: NonNegativeInteger(edit.nextKeypadSortOrder),
        },
        ownerOptions
      )
    })
    return ok(id)
  }

/**
 * Renames a tile or changes its rate or business activity: a field left
 * `undefined` stays as it is. A built-in tile is copied into catalog items
 * with the rest of the set first, in the same batch.
 */
export const updateKeypadTile =
  (
    tile: KeypadTileRef,
    changes: {
      readonly name?: NonEmptyString255
      readonly taxRateId?: TaxRateId | null
      readonly businessActivityId?: BusinessActivityId | null
    }
  ): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const values = removeUndefinedValues(changes)
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (Object.keys(values).length === 0) return ok()
    const { evolu, evoluOwner } = run.deps
    const edit = await run.ok(loadKeypadTileEdit())
    const id = tileId(edit.ids, edit.copies !== null, tile)
    if (id === undefined) return ok()
    await runMutationWithCompletion((options) => {
      const ownerOptions = { ...options, owner: evoluOwner }
      if (edit.copies !== null) {
        writeKeypadTileCopies(evolu, edit.copies, ownerOptions)
      }
      evolu.update("catalogItem", { id, ...values }, ownerOptions)
    })
    return ok()
  }

/**
 * Deletes a tile's catalog item, so it leaves the keypad and the catalog. A
 * built-in tile is copied with the rest of the set first, in the same
 * batch, so the others stay; with the last custom tile gone the keypad
 * sells the built-in set again.
 */
export const deleteKeypadTile =
  (tile: KeypadTileRef): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const edit = await run.ok(loadKeypadTileEdit())
    const id = tileId(edit.ids, edit.copies !== null, tile)
    if (id === undefined) return ok()
    await runMutationWithCompletion((options) => {
      const ownerOptions = { ...options, owner: evoluOwner }
      if (edit.copies !== null) {
        writeKeypadTileCopies(evolu, edit.copies, ownerOptions)
      }
      evolu.update("catalogItem", { id, isDeleted: sqliteTrue }, ownerOptions)
    })
    return ok()
  }

/**
 * Puts the keypad's tiles in this order, in one batch, a built-in set
 * copied first. Returns the tiles' ids in that order.
 */
export const orderKeypadTiles =
  (
    tiles: ReadonlyArray<KeypadTileRef>
  ): Task<ReadonlyArray<CatalogItemId>, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const edit = await run.ok(loadKeypadTileEdit())
    const ids = tiles.flatMap((tile) => {
      const id = tileId(edit.ids, edit.copies !== null, tile)
      return id === undefined ? [] : [id]
    })
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (ids.length === 0) return ok([])
    await runMutationWithCompletion((options) => {
      const ownerOptions = { ...options, owner: evoluOwner }
      if (edit.copies !== null) {
        writeKeypadTileCopies(evolu, edit.copies, ownerOptions)
      }
      for (const [index, id] of ids.entries()) {
        evolu.update(
          "catalogItem",
          { id, keypadSortOrder: NonNegativeInteger(index) },
          ownerOptions
        )
      }
    })
    return ok(ids)
  }

/**
 * Takes every item off the keypad, so it sells the built-in tiles again;
 * the items stay in the catalog.
 */
export const resetKeypadTiles =
  (): Task<void, never, EvoluDep & EvoluOwnerDep> => async (run) => {
    const { evolu, evoluOwner } = run.deps
    const tiles = await evolu.loadQuery(keypadTileItemsQuery)
    // An empty batch would never complete (`runMutationWithCompletion`).
    if (tiles.length === 0) return ok()
    await runMutationWithCompletion((options) => {
      for (const { id } of tiles) {
        evolu.update(
          "catalogItem",
          { id, keypadSortOrder: null },
          { ...options, owner: evoluOwner }
        )
      }
    })
    return ok()
  }
