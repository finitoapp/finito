import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  deleteBusinessActivity,
  findOrCreateBusinessActivity,
  renameBusinessActivity,
} from "./business-activity-actions.ts"
import {
  businessActivitiesQuery,
  businessActivityNamesQuery,
} from "./business-activity-queries.ts"
import { defaultBusinessActivityId } from "./business-activity-utils.ts"

describe("business activities (catalog/0017)", () => {
  test("find-or-create matches a name case and spaces aside", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect(
      await run.ok(findOrCreateBusinessActivity(NonEmptyString255(" shop ")))
    ).toBe(shop)
    // The default goes by its fallback name before anyone names it.
    expect(
      await run.ok(
        findOrCreateBusinessActivity(NonEmptyString255("hlavní činnost"))
      )
    ).toBe(defaultBusinessActivityId)
    await expect
      .poll(() => evolu.loadQuery(businessActivitiesQuery))
      .toEqual([{ id: shop, name: "Shop" }])
  }, 15_000)

  test("a rename to a taken name is refused", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    const cafe = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Café"))
    )
    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )

    expect(
      await run(
        renameBusinessActivity({ id: shop, name: NonEmptyString255(" CAFÉ ") })
      )
    ).toEqual({
      ok: false,
      error: { type: "BusinessActivityNameTaken", id: cafe },
    })
    expect(
      await run(
        renameBusinessActivity({ id: shop, name: NonEmptyString255("SHOP") })
      )
    ).toEqual({ ok: true, value: shop })
    await expect
      .poll(() => evolu.loadQuery(businessActivitiesQuery))
      .toEqual([
        { id: cafe, name: "Café" },
        { id: shop, name: "SHOP" },
      ])
  }, 15_000)

  test("renaming the default creates its row, listed first", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    const bar = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Bar"))
    )
    expect(
      await run(
        renameBusinessActivity({
          id: defaultBusinessActivityId,
          name: NonEmptyString255("Kavárna"),
        })
      )
    ).toEqual({ ok: true, value: defaultBusinessActivityId })

    await expect
      .poll(() => evolu.loadQuery(businessActivitiesQuery))
      .toEqual([
        { id: defaultBusinessActivityId, name: "Kavárna" },
        { id: bar, name: "Bar" },
      ])
  }, 15_000)

  test("the default cannot be deleted; another one leaves its name behind", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.orThrow(
      renameBusinessActivity({
        id: defaultBusinessActivityId,
        name: NonEmptyString255("Kavárna"),
      })
    )
    await run.ok(deleteBusinessActivity(defaultBusinessActivityId))
    await expect
      .poll(() => evolu.loadQuery(businessActivitiesQuery))
      .toEqual([{ id: defaultBusinessActivityId, name: "Kavárna" }])

    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect(await run(deleteBusinessActivity(shop))).toEqual({
      ok: true,
      value: shop,
    })
    await expect
      .poll(() => evolu.loadQuery(businessActivitiesQuery))
      .toEqual([{ id: defaultBusinessActivityId, name: "Kavárna" }])
    await expect
      .poll(() => evolu.loadQuery(businessActivityNamesQuery))
      .toContainEqual({ id: shop, name: "Shop" })
  }, 15_000)

  test("a rename may not take the name the default is shown by", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect(
      await run(
        renameBusinessActivity({
          id: shop,
          name: NonEmptyString255("main business activity"),
          shownDefaultName: "Main business activity",
        })
      )
    ).toEqual({
      ok: false,
      error: {
        type: "BusinessActivityNameTaken",
        id: defaultBusinessActivityId,
      },
    })
  }, 15_000)

  test("a rename of a business activity deleted meanwhile is refused", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    const shop = await run.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    await run.ok(deleteBusinessActivity(shop))

    expect(
      await run(
        renameBusinessActivity({ id: shop, name: NonEmptyString255("Store") })
      )
    ).toEqual({
      ok: false,
      error: { type: "BusinessActivityNotFound", id: shop },
    })
    await expect
      .poll(() => evolu.loadQuery(businessActivityNamesQuery))
      .toEqual([{ id: shop, name: "Shop" }])
  }, 15_000)

  test("two devices adding the same name make one business activity, and a name used before makes a new one", async () => {
    await using one = await createEvoluTest()
    await using other = await createEvoluTest()
    await using runOne = testCreateRun(evoluTestDeps(one.evolu))
    await using runOther = testCreateRun(evoluTestDeps(other.evolu))

    const shop = await runOne.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect(
      await runOther.ok(
        findOrCreateBusinessActivity(NonEmptyString255(" SHOP "))
      )
    ).toBe(shop)

    // Case and Unicode form aside: "á" typed as one character or as two.
    const cafe = await runOne.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Kavárna"))
    )
    expect(
      await runOther.ok(
        findOrCreateBusinessActivity(NonEmptyString255("KAVA\u0301RNA"))
      )
    ).toBe(cafe)

    // Renamed or deleted, its id is not handed out again.
    await runOne.orThrow(
      renameBusinessActivity({ id: shop, name: NonEmptyString255("Store") })
    )
    const newShop = await runOne.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect(newShop).not.toBe(shop)
    await runOne.ok(deleteBusinessActivity(newShop))
    const thirdShop = await runOne.ok(
      findOrCreateBusinessActivity(NonEmptyString255("Shop"))
    )
    expect([shop, newShop]).not.toContain(thirdShop)
  }, 15_000)
})
