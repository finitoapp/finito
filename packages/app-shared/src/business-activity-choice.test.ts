import { testCreateRun } from "@evolu/common"
import type { BusinessActivityId } from "@payky/core/modules/business-activity/business-activity-types"
import { defaultBusinessActivityId } from "@payky/core/modules/business-activity/business-activity-utils"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"

import {
  type BusinessActivityChoice,
  businessActivityChoiceLabel,
  businessActivityChoiceOf,
  businessActivityOptions,
  resolveBusinessActivityChoice,
} from "./business-activity-choice.ts"

const shop = "shop" as BusinessActivityId
const bar = "bar" as BusinessActivityId
const activities = [
  { id: shop, name: "Obchod" },
  { id: bar, name: "Bar" },
]
const named = [
  { id: defaultBusinessActivityId, name: "Kavárna" },
  ...activities,
]
const defaultChoice: BusinessActivityChoice = { kind: "default" }

const options = (
  query: string,
  list: ReadonlyArray<{ id: BusinessActivityId; name: string }> = activities,
  selected: BusinessActivityChoice = defaultChoice
) =>
  businessActivityOptions({
    activities: list,
    query,
    selected,
    defaultName: "Main business activity",
    addLabel: (name) => `Add “${name}”`,
  }).map((option) => [option.label, option.choice, option.isDefault])

describe("the business activity combobox (catalog/0017)", () => {
  test("lists the default first, under its translated name until named", () => {
    expect(options("")).toEqual([
      ["Main business activity", { kind: "default" }, true],
      ["Obchod", { kind: "existing", id: shop }, false],
      ["Bar", { kind: "existing", id: bar }, false],
    ])
  })

  test("lists a named default once, under its name, as the default", () => {
    expect(options("", named)).toEqual([
      ["Kavárna", { kind: "default" }, true],
      ["Obchod", { kind: "existing", id: shop }, false],
      ["Bar", { kind: "existing", id: bar }, false],
    ])
  })

  test("filters by what is typed and offers to add a new name", () => {
    expect(options("OB")).toEqual([
      ["Obchod", { kind: "existing", id: shop }, false],
      ["Add “OB”", { kind: "new", name: "OB" }, false],
    ])
  })

  test("offers no second activity for a name one spells, the default's included", () => {
    expect(options(" main BUSINESS activity ")).toEqual([
      ["Main business activity", { kind: "default" }, true],
    ])
    expect(options("kavárna", named)).toEqual([
      ["Kavárna", { kind: "default" }, true],
    ])
  })

  test("keeps a typed name waiting for the item's save as a row", () => {
    const snacks: BusinessActivityChoice = {
      kind: "new",
      name: NonEmptyString255("Snacks"),
    }
    expect(options("snacks", activities, snacks)).toEqual([
      ["Snacks", snacks, false],
    ])
  })

  test("reads null, the default's id and a deleted activity as the default", () => {
    expect(businessActivityChoiceOf(null)).toEqual(defaultChoice)
    expect(businessActivityChoiceOf(defaultBusinessActivityId)).toEqual(
      defaultChoice
    )
    expect(
      businessActivityChoiceLabel({
        choice: businessActivityChoiceOf("gone" as BusinessActivityId),
        activities: named,
        defaultName: "Main business activity",
      })
    ).toBe("Kavárna")
  })

  test("saves the default as null, a typed default name included", async () => {
    // No activity named yet: "hlavní činnost" is the default's fallback name.
    const deps = {
      evolu: { loadQuery: () => Promise.resolve([]) },
      evoluOwner: {},
    } as unknown as Parameters<
      ReturnType<typeof resolveBusinessActivityChoice>
    >[0]["deps"]
    await using run = testCreateRun(deps)

    expect(await run.ok(resolveBusinessActivityChoice(defaultChoice))).toBe(
      null
    )
    expect(
      await run.ok(
        resolveBusinessActivityChoice({
          kind: "new",
          name: NonEmptyString255("hlavní činnost"),
        })
      )
    ).toBe(null)
    expect(
      await run.ok(
        resolveBusinessActivityChoice({ kind: "existing", id: shop })
      )
    ).toBe(shop)
  })
})
