import { type Run, testCreateRun } from "@evolu/common"
import { describe, expect, test, vi } from "vitest"
import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import { createTestDateDep } from "../../testing/date-dep.ts"
import {
  completeIdentityAndSwitchDocumentsOn,
  offerDocuments,
  testBusinessIdentity,
  testVatNumber,
} from "../../testing/documents.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  deleteBusinessActivity,
  findOrCreateBusinessActivity,
} from "../business-activity/business-activity-actions.ts"
import { createCatalogCategoryAtEnd } from "../catalog-category/catalog-category-actions.ts"
import { catalogCategoriesQuery } from "../catalog-category/catalog-category-queries.ts"
import {
  saveBusinessIdentity,
  setLegalEntity,
} from "../legal-entity/legal-entity-actions.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  PositiveNumber,
} from "../shared/schema.ts"
import {
  createTaxRate,
  seedTaxRatesForCountry,
} from "../tax-rate/tax-rate-actions.ts"
import { activeTaxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  createCatalogItem,
  createCatalogItemAtEnd,
  createCatalogItemsAtEnd,
  createStarterItems,
  deleteCatalogItem,
  updateCatalogItem,
} from "./catalog-item-actions.ts"
import {
  catalogItemByIdQuery,
  catalogItemsQuery,
} from "./catalog-item-queries.ts"
import type { StarterItem } from "./catalog-item-types.ts"

describe("catalog item actions", () => {
  test("creates and updates a catalog item through real Evolu", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Coffee"),
        description: NonEmptyString255("Double espresso"),
        internalName: NonEmptyString255("COF-01"),
        internalDescription: NonEmptyString255("Uses the cheap beans"),
        sku: NonEmptyString255("SKU-001"),
        currency: "CZK",
        unitAmount: NonNegativeInteger(5900),
        sortOrder: NonNegativeInteger(10),
        scanCode: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          name: "Coffee",
          description: "Double espresso",
          internalName: "COF-01",
          internalDescription: "Uses the cheap beans",
          sku: "SKU-001",
          currency: "CZK",
          unitAmount: 5900,
          sortOrder: 10,
          scanCode: null,
        },
      ])

    expect(
      await run.orThrow(
        updateCatalogItem({
          id,
          name: NonEmptyString255("Espresso"),
          description: null,
          internalName: null,
          internalDescription: null,
          sku: null,
          currency: undefined,
          unitAmount: NonNegativeInteger(6900),
          sortOrder: undefined,
        })
      )
    ).toBe(id)

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          name: "Espresso",
          description: null,
          internalName: null,
          internalDescription: null,
          sku: null,
          currency: "CZK",
          unitAmount: 6900,
          sortOrder: 10,
          scanCode: null,
        },
      ])
  }, 15_000)

  test("persists and clears a scan code", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Coffee"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(5900),
        sortOrder: NonNegativeInteger(0),
        scanCode: NonEmptyString255("8594001234567"),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, scanCode: "8594001234567" }])

    await run.orThrow(
      updateCatalogItem({
        id,
        scanCode: NonEmptyString255("8594007654321"),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, scanCode: "8594007654321" }])

    await run.orThrow(updateCatalogItem({ id, scanCode: null }))

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, scanCode: null }])
  }, 15_000)

  test("appends catalog items with an increasing sortOrder", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const firstId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Coffee"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(5900),
        scanCode: null,
      })
    )
    const secondId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Tea"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(4900),
        scanCode: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemsQuery))
      .toMatchObject([
        { id: firstId, sortOrder: 0 },
        { id: secondId, sortOrder: 1 },
      ])
  }, 15_000)

  test("appends past a two-digit sortOrder", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    // 10 after 9, the pair a lexical comparison gets backwards ("9" > "10"),
    // which would append the next item at 10 — on top of an item already
    // there. `sortOrder` lives in an `any` column, so its storage type does
    // not settle which comparison SQLite applies; the tests above stop at
    // single digits, where the two agree.
    for (const [name, sortOrder] of [
      ["Ninth", 9],
      ["Tenth", 10],
    ] as const) {
      await run.orThrow(
        createCatalogItem({
          deviceId: null,
          categoryId: null,
          name: NonEmptyString255(name),
          description: null,
          currency: "CZK",
          unitAmount: NonNegativeInteger(5900),
          sortOrder: NonNegativeInteger(sortOrder),
          scanCode: null,
        })
      )
    }

    const appendedId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Eleventh"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(4900),
        scanCode: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(appendedId)))
      .toMatchObject([{ id: appendedId, sortOrder: 11 }])
  }, 15_000)

  test("appends over a deleted item's sortOrder", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    // Deleting the last item frees its `sortOrder` for the next one, because
    // the highest value is read over non-deleted items only. Harmless — order
    // is presentational here, unlike a bill's `displayNumber` — but it is the
    // behaviour, and it is what says the predicates behind the highest-value
    // lookup still match the listing's.
    const firstId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Coffee"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(5900),
        scanCode: null,
      })
    )
    const deletedId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Tea"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(4900),
        scanCode: null,
      })
    )
    await run.ok(deleteCatalogItem(deletedId))

    const appendedId = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Cocoa"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(3900),
        scanCode: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemsQuery))
      .toMatchObject([
        { id: firstId, sortOrder: 0 },
        { id: appendedId, sortOrder: 1 },
      ])
  }, 15_000)

  test("soft-deletes a catalog item and hides it from queries", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.orThrow(
      createCatalogItem({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Coffee"),
        description: null,
        currency: "CZK",
        unitAmount: NonNegativeInteger(5900),
        sortOrder: NonNegativeInteger(0),
        scanCode: null,
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogItemsQuery))
      .toMatchObject([{ id }])

    expect(await run.ok(deleteCatalogItem(id))).toBe(id)

    await expect.poll(() => evolu.loadQuery(catalogItemsQuery)).toEqual([])
  }, 15_000)
})

describe("catalog item library product", () => {
  const espresso = {
    deviceId: null,
    categoryId: null,
    name: NonEmptyString255("Espresso"),
    currency: "CZK",
    unitAmount: NonNegativeInteger(5_900),
  } as const

  test("an item created without a library product has none", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))

    const id = await run.orThrow(createCatalogItemAtEnd(espresso))

    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, libraryProductId: null }])
  }, 15_000)

  test("renaming an item keeps its library product, and clearing it removes it", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))

    const id = await run.orThrow(
      createCatalogItemAtEnd({
        ...espresso,
        libraryProductId: NonEmptyString255("espresso"),
      })
    )
    await run.orThrow(
      updateCatalogItem({ id, name: NonEmptyString255("Our espresso") })
    )
    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([
        { id, name: "Our espresso", libraryProductId: "espresso" },
      ])

    await run.orThrow(updateCatalogItem({ id, libraryProductId: null }))
    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, libraryProductId: null }])
  }, 15_000)
})

describe("catalog item business activity (catalog/0017)", () => {
  test("create and update write the activity; a deleted one reads as the default", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const cafe = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Café"))
    )
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )

    const id = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Mug"),
        currency: "CZK",
        unitAmount: NonNegativeInteger(25_000),
        businessActivityId: cafe,
      })
    )
    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, businessActivityId: cafe }])

    await run.orThrow(updateCatalogItem({ id, businessActivityId: shop }))
    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, businessActivityId: shop }])

    await run.ok(deleteBusinessActivity(shop))
    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, name: "Mug", businessActivityId: null }])
  }, 15_000)
})

describe("createCatalogItemsAtEnd", () => {
  const item = (name: string, unitAmount: number) =>
    ({
      deviceId: null,
      categoryId: null,
      name: NonEmptyString255(name),
      currency: "CZK",
      unitAmount: Integer(unitAmount),
    }) as const

  test("appends the items in the order given after the last one", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))
    const existing = await run.orThrow(
      createCatalogItemAtEnd(item("Water", 2_000))
    )

    const [espresso, cappuccino] = await run.orThrow(
      createCatalogItemsAtEnd([
        {
          ...item("Espresso", 5_900),
          libraryProductId: NonEmptyString255("espresso"),
        },
        item("Cappuccino", 6_900),
      ])
    )

    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemsQuery))
      .toMatchObject([
        { id: existing, sortOrder: 0 },
        {
          id: espresso,
          name: "Espresso",
          unitAmount: 5_900,
          sortOrder: 1,
          libraryProductId: "espresso",
        },
        {
          id: cappuccino,
          name: "Cappuccino",
          unitAmount: 6_900,
          sortOrder: 2,
          libraryProductId: null,
        },
      ])
  }, 15_000)

  test("writes none of the items when one breaks the pricing rules", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await expect(
      run(
        createCatalogItemsAtEnd([item("Espresso", 5_900), item("Tap water", 0)])
      )
    ).resolves.toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })
    expect(await testEvolu.evolu.loadQuery(catalogItemsQuery)).toEqual([])
  }, 15_000)

  test("writes nothing for no items", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))

    await expect(run(createCatalogItemsAtEnd([]))).resolves.toEqual({
      ok: true,
      value: [],
    })
    expect(await testEvolu.evolu.loadQuery(catalogItemsQuery)).toEqual([])
  }, 15_000)
})

describe("createStarterItems", () => {
  const starterItem = (
    name: string,
    unitAmount: number,
    categoryName: string | null,
    taxRatePercentage: number | null
  ): StarterItem => ({
    name: NonEmptyString255(name),
    libraryProductId: NonEmptyString255(name.toLowerCase().replace(/ /g, "-")),
    unitAmount: NonNegativeInteger(unitAmount),
    categoryName:
      categoryName === null ? null : NonEmptyString255(categoryName),
    taxRatePercentage:
      taxRatePercentage === null ? null : TaxRatePercentage(taxRatePercentage),
  })

  test("creates the items after the last one, in the categories they name, at the account's VAT rates", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.ok(seedTaxRatesForCountry("CZ"))
    const coffee = await run.ok(
      createCatalogCategoryAtEnd({
        deviceId: null,
        name: NonEmptyString255("káva"),
      })
    )
    const water = await run.orThrow(
      createCatalogItemAtEnd({
        deviceId: null,
        categoryId: null,
        name: NonEmptyString255("Water"),
        currency: "CZK",
        unitAmount: Integer(2_000),
      })
    )

    const ids = await run.orThrow(
      createStarterItems({
        currency: "CZK",
        items: [
          starterItem("Espresso", 5_900, "Káva", 1200),
          starterItem("Točené pivo 0,5 l", 6_500, "Pivo", 2100),
          starterItem("Cappuccino", 0, "Káva", 1200),
          // No category, and no Czech rate of 15 %.
          starterItem("Tonic", 4_500, null, 1500),
        ],
      })
    )

    await expect.poll(() => evolu.loadQuery(catalogItemsQuery)).toHaveLength(5)
    const [items, categories, taxRates] = await Promise.all([
      evolu.loadQuery(catalogItemsQuery),
      evolu.loadQuery(catalogCategoriesQuery),
      evolu.loadQuery(activeTaxRatesQuery),
    ])
    const beer = categories.find(({ name }) => name === "Pivo")?.id
    const taxRateId = (rate: number) =>
      taxRates.find((taxRate) => taxRate.rate === rate)?.id
    // "Káva" is the merchant's "káva"; "Pivo" is made after it.
    expect(categories.map(({ name }) => name)).toEqual(["káva", "Pivo"])
    expect(items.map(({ id }) => id)).toEqual([water, ...ids])
    expect(items.slice(1)).toEqual([
      expect.objectContaining({
        name: "Espresso",
        libraryProductId: "espresso",
        currency: "CZK",
        unitAmount: 5_900,
        categoryId: coffee,
        taxRateId: taxRateId(1200),
        sortOrder: 1,
      }),
      expect.objectContaining({
        name: "Točené pivo 0,5 l",
        categoryId: beer,
        taxRateId: taxRateId(2100),
        sortOrder: 2,
      }),
      expect.objectContaining({
        name: "Cappuccino",
        unitAmount: 0,
        categoryId: coffee,
        sortOrder: 3,
      }),
      expect.objectContaining({
        name: "Tonic",
        categoryId: null,
        taxRateId: null,
        sortOrder: 4,
      }),
    ])
    expect(taxRateId(1200)).toBeDefined()
  }, 15_000)

  test("writes the new categories and the items in one batch", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const upsertSpy = vi.spyOn(evolu, "upsert")

    await run.orThrow(
      createStarterItems({
        currency: "CZK",
        items: [
          starterItem("Espresso", 5_900, "Káva", null),
          starterItem("Točené pivo 0,5 l", 6_500, "Pivo", null),
        ],
      })
    )

    const calls = upsertSpy.mock.calls
    upsertSpy.mockRestore()
    expect(calls.map(([table]) => table).toSorted()).toEqual([
      "catalogCategory",
      "catalogCategory",
      "catalogItem",
      "catalogItem",
    ])
    expect(new Set(calls.map((call) => call[2]?.onComplete)).size).toBe(1)
  }, 15_000)

  test("writes no category and no item when one breaks the pricing rules", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    // A VAT payer, which a product given away without a VAT rate breaks
    // (catalog/0001).
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await expect(
      run(
        createStarterItems({
          currency: "CZK",
          items: [
            starterItem("Espresso", 5_900, "Káva", null),
            starterItem("Tap water", 0, "Nápoje", null),
          ],
        })
      )
    ).resolves.toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })
    const [items, categories] = await Promise.all([
      evolu.loadQuery(catalogItemsQuery),
      evolu.loadQuery(catalogCategoriesQuery),
    ])
    expect([items, categories]).toEqual([[], []])
  }, 15_000)

  test("writes nothing for no items", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const upsertSpy = vi.spyOn(evolu, "upsert")

    await expect(
      run(createStarterItems({ currency: "CZK", items: [] }))
    ).resolves.toEqual({ ok: true, value: [] })
    expect(upsertSpy).not.toHaveBeenCalled()
    upsertSpy.mockRestore()
  }, 15_000)
})

describe("catalog item pricing", () => {
  /** Sets the account's VAT payer flag and creates one VAT rate. */
  const setUpPricing = async (
    run: Run<EvoluDep & EvoluOwnerDep>,
    vatPayer: boolean
  ) => {
    await run.ok(setLegalEntity({ country: "CZ", vatPayer }))
    return run.ok(
      createTaxRate({
        name: NonEmptyString255("Standard"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
  }

  const water = {
    deviceId: null,
    categoryId: null,
    name: NonEmptyString255("Tap water"),
    description: null,
    currency: "CZK",
    unitAmount: NonNegativeInteger(0),
    scanCode: null,
  } as const

  test("a VAT payer cannot save a zero-priced item without a VAT rate", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)
    const taxRateId = await setUpPricing(run, true)

    await expect(
      run(createCatalogItemAtEnd({ ...water, taxRateId: null }))
    ).resolves.toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })

    const id = await run.orThrow(
      createCatalogItemAtEnd({ ...water, taxRateId })
    )
    // Neither clearing the rate of a free item nor making an item without a
    // rate free gets past the rule.
    await expect(
      run(updateCatalogItem({ id, taxRateId: null }))
    ).resolves.toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })
    const coffee = await run.orThrow(
      createCatalogItemAtEnd({
        ...water,
        name: NonEmptyString255("Coffee"),
        unitAmount: NonNegativeInteger(5_900),
        taxRateId: null,
      })
    )
    await expect(
      run(updateCatalogItem({ id: coffee, unitAmount: NonNegativeInteger(0) }))
    ).resolves.toEqual({
      ok: false,
      error: { type: "ZeroPriceWithoutTaxRate" },
    })
    await expect(
      run(
        updateCatalogItem({
          id: coffee,
          unitAmount: NonNegativeInteger(0),
          taxRateId,
        })
      )
    ).resolves.toEqual({ ok: true, value: coffee })
  }, 15_000)

  test("an account that is not a VAT payer saves a zero-priced item without a VAT rate", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)
    await setUpPricing(run, false)

    const id = await run.orThrow(
      createCatalogItemAtEnd({ ...water, taxRateId: null })
    )

    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, unitAmount: 0, taxRateId: null }])
  }, 15_000)

  test("an update that touches neither the price nor the rate is not judged", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)
    await setUpPricing(run, false)
    const id = await run.orThrow(
      createCatalogItemAtEnd({ ...water, taxRateId: null })
    )
    // The account becomes a VAT payer after the free item was saved.
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))

    await expect(
      run(updateCatalogItem({ id, name: NonEmptyString255("Still water") }))
    ).resolves.toEqual({ ok: true, value: id })
  }, 15_000)
})

describe("catalog item sold by a unit", () => {
  test("keeps its unit, quantity and switches, and refuses a quantity its unit cannot hold", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const cement = {
      name: NonEmptyString255("Cement"),
      currency: "CZK",
      unitAmount: Integer(640),
      unit: NonEmptyString255("KGM"),
      unitQuantity: PositiveNumber(12.5),
      customPrice: 1,
      customUnitQuantity: 1,
      customName: 1,
    } as const
    const refused = { ok: false, error: { type: "UnitQuantityInvalid" } }

    const id = await run.orThrow(createCatalogItemAtEnd(cement))

    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, ...cement }])
    await expect(
      run(createCatalogItemAtEnd({ ...cement, unit: null }))
    ).resolves.toEqual(refused)
    await expect(run(updateCatalogItem({ id, unit: null }))).resolves.toEqual(
      refused
    )
    await expect(
      run(
        updateCatalogItem({
          id,
          unit: null,
          unitQuantity: PositiveNumber(12),
          customUnitQuantity: null,
          customName: null,
        })
      )
    ).resolves.toEqual({ ok: true, value: id })
    await expect
      .poll(() => evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ customUnitQuantity: null, customName: null }])
  }, 15_000)
})

describe("catalog item on an account that asks for rates", () => {
  const cake = {
    deviceId: null,
    categoryId: null,
    name: NonEmptyString255("Domácí koláč"),
    description: null,
    currency: "CZK",
    unitAmount: NonNegativeInteger(6_500),
    scanCode: null,
  } as const

  test("refuses a new item, a new price and a cleared rate without a VAT rate, and still renames an older item", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await offerDocuments(run, { vatPayer: true })
    const taxRateId = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Standard"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )
    const olderItem = await run.orThrow(
      createCatalogItemAtEnd({ ...cake, taxRateId: null })
    )
    await completeIdentityAndSwitchDocumentsOn(run, { vatPayer: true })
    const withoutTaxRate = { ok: false, error: { type: "ItemWithoutTaxRate" } }

    await expect(
      run(createCatalogItemAtEnd({ ...cake, taxRateId: null }))
    ).resolves.toEqual(withoutTaxRate)
    await expect(
      run(
        updateCatalogItem({
          id: olderItem,
          unitAmount: NonNegativeInteger(6_900),
        })
      )
    ).resolves.toEqual(withoutTaxRate)
    const espresso = await run.orThrow(
      createCatalogItemAtEnd({ ...cake, taxRateId })
    )
    await expect(
      run(updateCatalogItem({ id: espresso, taxRateId: null }))
    ).resolves.toEqual(withoutTaxRate)

    await run.orThrow(
      updateCatalogItem({
        id: olderItem,
        name: NonEmptyString255("Koláč dne"),
      })
    )
    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(olderItem)))
      .toMatchObject([{ name: "Koláč dne", taxRateId: null }])
  }, 15_000)

  test("saves an item without a VAT rate while only the documents switch is off", async () => {
    await using testEvolu = await createEvoluTest()
    await using run = testCreateRun(evoluTestDeps(testEvolu.evolu))
    await offerDocuments(run, { vatPayer: true })
    await run.orThrow(
      saveBusinessIdentity({
        ...testBusinessIdentity,
        vatNumber: testVatNumber,
      })
    )

    await run.orThrow(createCatalogItemAtEnd({ ...cake, taxRateId: null }))
  }, 15_000)

  test("refuses a starter pack whole when a priced product of it has no VAT rate of the account's", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
      ...createTestDateDep(),
    } satisfies EvoluDep & EvoluOwnerDep & DateDep
    await using run = testCreateRun(deps)
    await offerDocuments(run, { vatPayer: true })
    await completeIdentityAndSwitchDocumentsOn(run, { vatPayer: true })

    await expect(
      run(
        createStarterItems({
          currency: "CZK",
          items: [
            {
              name: NonEmptyString255("Espresso"),
              libraryProductId: NonEmptyString255("espresso"),
              unitAmount: NonNegativeInteger(5_900),
              categoryName: NonEmptyString255("Káva"),
              taxRatePercentage: TaxRatePercentage(2100),
            },
          ],
        })
      )
    ).resolves.toEqual({ ok: false, error: { type: "ItemWithoutTaxRate" } })
    const [items, categories] = await Promise.all([
      testEvolu.evolu.loadQuery(catalogItemsQuery),
      testEvolu.evolu.loadQuery(catalogCategoriesQuery),
    ])
    expect([items, categories]).toEqual([[], []])
  }, 15_000)
})

describe("catalog item discounts", () => {
  const discount = {
    deviceId: null,
    categoryId: null,
    name: NonEmptyString255("Loyalty discount"),
    description: null,
    currency: "CZK",
    unitAmount: Integer(-5_000),
    scanCode: null,
  } as const

  test("a discount with a VAT rate cannot be saved", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: true }))
    const taxRateId = await run.ok(
      createTaxRate({
        name: NonEmptyString255("Standard"),
        rate: TaxRatePercentage(2100),
        isDefault: true,
      })
    )

    await expect(
      run(createCatalogItemAtEnd({ ...discount, taxRateId }))
    ).resolves.toEqual({ ok: false, error: { type: "DiscountWithTaxRate" } })

    const id = await run.orThrow(
      createCatalogItemAtEnd({ ...discount, taxRateId: null })
    )
    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(id)))
      .toMatchObject([{ id, unitAmount: -5_000, taxRateId: null }])

    // An update of the rate alone is judged against the stored price.
    await expect(run(updateCatalogItem({ id, taxRateId }))).resolves.toEqual({
      ok: false,
      error: { type: "DiscountWithTaxRate" },
    })
  }, 15_000)

  test("an update cannot change the sign of a price", async () => {
    await using testEvolu = await createEvoluTest()
    const deps = {
      ...evoluTestDeps(testEvolu.evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)
    await run.ok(setLegalEntity({ country: "CZ", vatPayer: false }))

    const discountId = await run.orThrow(
      createCatalogItemAtEnd({ ...discount, taxRateId: null })
    )
    const coffee = await run.orThrow(
      createCatalogItemAtEnd({
        ...discount,
        name: NonEmptyString255("Coffee"),
        unitAmount: Integer(5_900),
        taxRateId: null,
      })
    )
    const signChange = {
      ok: false,
      error: { type: "CatalogItemPriceSignChange" },
    }

    await expect(
      run(updateCatalogItem({ id: discountId, unitAmount: Integer(5_000) }))
    ).resolves.toEqual(signChange)
    await expect(
      run(updateCatalogItem({ id: discountId, unitAmount: Integer(0) }))
    ).resolves.toEqual(signChange)
    await expect(
      run(updateCatalogItem({ id: coffee, unitAmount: Integer(-5_900) }))
    ).resolves.toEqual(signChange)

    // The amount of a discount may still change, as long as it stays one.
    await expect(
      run(updateCatalogItem({ id: discountId, unitAmount: Integer(-7_500) }))
    ).resolves.toEqual({ ok: true, value: discountId })
    await expect
      .poll(() => testEvolu.evolu.loadQuery(catalogItemByIdQuery(discountId)))
      .toMatchObject([{ unitAmount: -7_500 }])
  }, 15_000)
})
