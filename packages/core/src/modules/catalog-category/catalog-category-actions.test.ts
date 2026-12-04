import { type Run, testCreateRun } from "@evolu/common"
import { describe, expect, test, vi } from "vitest"
import type { EvoluOwnerDep } from "../../deps.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { NonEmptyString255, NonNegativeInteger } from "../shared/schema.ts"
import {
  createCatalogCategory,
  createCatalogCategoryAtEnd,
  deleteCatalogCategory,
  findOrCreateCatalogCategory,
  moveCatalogCategory,
  renameCatalogCategory,
  updateCatalogCategory,
} from "./catalog-category-actions.ts"
import {
  catalogCategoriesQuery,
  catalogCategoryByIdQuery,
} from "./catalog-category-queries.ts"
import type { CatalogCategoryId } from "./catalog-category-types.ts"

describe("catalog category actions", () => {
  test("creates and updates a catalog category through real Evolu", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.ok(
      createCatalogCategory({
        deviceId: null,
        name: NonEmptyString255("Drinks"),
        sortOrder: NonNegativeInteger(10),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogCategoryByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          name: "Drinks",
          sortOrder: 10,
        },
      ])

    expect(
      await run.ok(
        updateCatalogCategory({
          id,
          name: NonEmptyString255("Beverages"),
          sortOrder: undefined,
        })
      )
    ).toBe(id)

    await expect
      .poll(() => evolu.loadQuery(catalogCategoryByIdQuery(id)))
      .toMatchObject([
        {
          id,
          deviceId: null,
          name: "Beverages",
          sortOrder: 10,
        },
      ])
  }, 15_000)

  test("appends catalog categories with an increasing sortOrder", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const firstId = await run.ok(
      createCatalogCategoryAtEnd({
        deviceId: null,
        name: NonEmptyString255("Drinks"),
      })
    )
    const secondId = await run.ok(
      createCatalogCategoryAtEnd({
        deviceId: null,
        name: NonEmptyString255("Food"),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogCategoriesQuery))
      .toMatchObject([
        { id: firstId, sortOrder: 0 },
        { id: secondId, sortOrder: 1 },
      ])
  }, 15_000)

  test("soft-deletes a catalog category and hides it from queries", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.ok(
      createCatalogCategory({
        deviceId: null,
        name: NonEmptyString255("Drinks"),
        sortOrder: NonNegativeInteger(0),
      })
    )

    await expect
      .poll(() => evolu.loadQuery(catalogCategoriesQuery))
      .toMatchObject([{ id }])

    expect(await run.ok(deleteCatalogCategory(id))).toBe(id)

    await expect.poll(() => evolu.loadQuery(catalogCategoriesQuery)).toEqual([])
  }, 15_000)
})

describe("moveCatalogCategory", () => {
  /** Coffee, Tea and Cake in that order, and a reader of their names. */
  const setUpCategories = async (
    evolu: EvoluDep["evolu"],
    run: Run<EvoluDep & EvoluOwnerDep>
  ) => {
    const ids: CatalogCategoryId[] = []
    for (const name of ["Coffee", "Tea", "Cake"]) {
      ids.push(
        await run.ok(
          createCatalogCategoryAtEnd({
            deviceId: null,
            name: NonEmptyString255(name),
          })
        )
      )
    }
    const names = async () =>
      (await evolu.loadQuery(catalogCategoriesQuery)).map(({ name }) => name)
    await expect.poll(names).toEqual(["Coffee", "Tea", "Cake"])
    const [coffee, tea, cake] = ids
    if (coffee === undefined || tea === undefined || cake === undefined)
      throw new Error("Three categories were created.")
    return { coffee, tea, cake, names }
  }

  test("swaps a category with its neighbour in one batch", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const { tea, cake, names } = await setUpCategories(evolu, run)
    const updateSpy = vi.spyOn(evolu, "update")

    await run.ok(moveCatalogCategory({ id: tea, direction: "up" }))
    await expect.poll(names).toEqual(["Tea", "Coffee", "Cake"])
    const calls = updateSpy.mock.calls
    updateSpy.mockRestore()
    expect(calls).toHaveLength(2)
    expect(new Set(calls.map((call) => call[2]?.onComplete)).size).toBe(1)

    await run.ok(moveCatalogCategory({ id: cake, direction: "up" }))
    await expect.poll(names).toEqual(["Tea", "Cake", "Coffee"])
  }, 15_000)

  test("does nothing at either end", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const { coffee, cake, names } = await setUpCategories(evolu, run)
    const updateSpy = vi.spyOn(evolu, "update")

    await run.ok(moveCatalogCategory({ id: coffee, direction: "up" }))
    await run.ok(moveCatalogCategory({ id: cake, direction: "down" }))

    expect(updateSpy).not.toHaveBeenCalled()
    updateSpy.mockRestore()
    expect(await names()).toEqual(["Coffee", "Tea", "Cake"])
  }, 15_000)

  test("moves past a deleted category to the next live one", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const { coffee, tea, names } = await setUpCategories(evolu, run)
    await run.ok(deleteCatalogCategory(tea))
    await expect.poll(names).toEqual(["Coffee", "Cake"])

    await run.ok(moveCatalogCategory({ id: coffee, direction: "down" }))

    await expect.poll(names).toEqual(["Cake", "Coffee"])
  }, 15_000)
})

describe("a category is made on the item (navigation/0003)", () => {
  test("creates the category the first time and reuses it by name afterwards", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Drinks"))
    )
    await expect
      .poll(() => evolu.loadQuery(catalogCategoriesQuery))
      .toMatchObject([{ id, name: "Drinks", sortOrder: 0 }])

    expect(
      await run.ok(findOrCreateCatalogCategory(NonEmptyString255(" drinks ")))
    ).toBe(id)
    const other = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Snacks"))
    )
    expect(other).not.toBe(id)
    await expect
      .poll(() => evolu.loadQuery(catalogCategoriesQuery))
      .toMatchObject([
        { id, name: "Drinks" },
        { id: other, name: "Snacks", sortOrder: 1 },
      ])
  }, 15_000)
})

describe("a category is renamed from the item (catalog/0004)", () => {
  test("renames it, its own name in another case included", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const id = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Drnks"))
    )

    expect(
      await run(
        renameCatalogCategory({ id, name: NonEmptyString255("Drinks") })
      )
    ).toEqual({ ok: true, value: id })
    await expect
      .poll(() => evolu.loadQuery(catalogCategoryByIdQuery(id)))
      .toMatchObject([{ id, name: "Drinks" }])

    expect(
      await run(
        renameCatalogCategory({ id, name: NonEmptyString255("DRINKS") })
      )
    ).toEqual({ ok: true, value: id })
    await expect
      .poll(() => evolu.loadQuery(catalogCategoryByIdQuery(id)))
      .toMatchObject([{ id, name: "DRINKS" }])
  }, 15_000)

  test("refuses a name another category spells, writing nothing", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const drinks = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Drinks"))
    )
    const snacks = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Snacks"))
    )

    expect(
      await run(
        renameCatalogCategory({
          id: snacks,
          name: NonEmptyString255(" drinks "),
        })
      )
    ).toEqual({
      ok: false,
      error: { type: "CatalogCategoryNameTaken", id: drinks },
    })
    await expect
      .poll(() => evolu.loadQuery(catalogCategoriesQuery))
      .toMatchObject([
        { id: drinks, name: "Drinks" },
        { id: snacks, name: "Snacks" },
      ])
  }, 15_000)

  test("takes the name of a deleted category", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const deps = {
      ...evoluTestDeps(evolu),
    } satisfies EvoluDep & EvoluOwnerDep
    await using run = testCreateRun(deps)

    const gone = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Drinks"))
    )
    await run.ok(deleteCatalogCategory(gone))
    const id = await run.ok(
      findOrCreateCatalogCategory(NonEmptyString255("Beverages"))
    )

    expect(
      await run(
        renameCatalogCategory({ id, name: NonEmptyString255("Drinks") })
      )
    ).toEqual({ ok: true, value: id })
  }, 15_000)
})
