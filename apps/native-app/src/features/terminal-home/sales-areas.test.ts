import type { AreaId } from "@payky/core/modules/area/area-types"
import { createRowId } from "@payky/core/modules/shared/evolu-utils"
import { jsonCodec } from "@payky/core/zod-utils"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  type AreaFilter,
  AreaFilterSchema,
  planSection,
  salesAreas,
  standsOnPlan,
  TablesViewSchema,
} from "./sales-areas.ts"

// A new area's room, 20 × 14 cells (catalog/0014).
const area = (name: string) => ({
  id: createRowId<"Area">(),
  name,
  planWidth: 20,
  planHeight: 14,
})
const hall = area("Hall")
const terrace = area("Terrace")
const bar = area("Bar")
const table = (name: string, areaId: AreaId | null) => ({ name, areaId })
const one = table("1", hall.id)
const two = table("2", hall.id)
const t1 = table("T1", terrace.id)
const loose = table("Window", null)
const orphan = table("Old", createRowId<"Area">())

const names = (result: {
  readonly sections: ReadonlyArray<{
    readonly area: { readonly name: string } | null
    readonly tables: ReadonlyArray<{ readonly name: string }>
  }>
}) =>
  result.sections.map((section) => [
    section.area?.name ?? null,
    section.tables.map(({ name }) => name),
  ])

describe("home's areas (navigation/0016)", () => {
  test("everything is each area with tables, in order, then the tables in none", () => {
    const result = salesAreas({
      areas: [hall, bar, terrace],
      tables: [one, t1, loose, two, orphan],
      stored: "all",
    })
    expect(result.showChips).toBe(true)
    expect(result.areaSections.map((section) => section.area?.name)).toEqual([
      "Hall",
      "Terrace",
    ])
    expect(names(result)).toEqual([
      ["Hall", ["1", "2"]],
      ["Terrace", ["T1"]],
      [null, ["Window", "Old"]],
    ])
  })

  test("a chip shows one area, or no tables for the bills on no table", () => {
    const areas = [hall, terrace]
    const tables = [one, t1, loose]
    expect(names(salesAreas({ areas, tables, stored: terrace.id }))).toEqual([
      ["Terrace", ["T1"]],
    ])
    const noTable = salesAreas({ areas, tables, stored: "noTable" })
    expect(noTable.filter).toBe("noTable")
    expect(noTable.sections).toEqual([])
  })

  test("a chip whose area is gone or empty falls back to everything", () => {
    expect(
      salesAreas({ areas: [hall, bar], tables: [one], stored: bar.id }).filter
    ).toBe("all")
    expect(
      salesAreas({ areas: [hall], tables: [one], stored: terrace.id }).filter
    ).toBe("all")
  })

  test("without areas holding tables there are no chips and one grid", () => {
    for (const areas of [[], [bar]]) {
      const result = salesAreas({ areas, tables: [loose], stored: "noTable" })
      expect(result.showChips).toBe(false)
      expect(result.filter).toBe("all")
      expect(names(result)).toEqual([[null, ["Window"]]])
    }
  })

  test("the chip a device picked is written and read back as it was", () => {
    const codec = jsonCodec(AreaFilterSchema)
    for (const filter of ["all", "noTable", hall.id] as const) {
      expect(z.decode(codec, z.encode(codec, filter))).toBe(filter)
    }
    expect(z.safeDecode(codec, '"not an area"').success).toBe(false)
  })
})

describe("an area's plan (navigation/0018)", () => {
  // Square, two seats: 2 × 2 cells (`defaultTableSize`).
  const at = (
    name: string,
    areaId: AreaId,
    planX: number | null,
    planY: number | null
  ) => ({
    ...table(name, areaId),
    shape: null,
    seatCount: 2,
    planW: null,
    planH: null,
    planX,
    planY,
  })
  const placed = at("1", hall.id, 2, 3)
  const unplaced = at("2", hall.id, null, null)
  // Placed on one axis only is not placed.
  const half = at("T1", terrace.id, null, 1)
  // At the far corner of the 20 × 14 room, and a cell past it.
  const corner = at("3", hall.id, 18, 12)
  const pastWall = at("4", hall.id, 19, 12)
  const tables = [placed, unplaced, half]
  const plan = (stored: AreaFilter, shown: typeof tables) =>
    planSection({
      filter: stored,
      sections: salesAreas({
        areas: [hall, terrace],
        tables: shown,
        stored,
      }).sections,
    })

  test("is offered for the one area a chip shows once one of its tables has a place", () => {
    const offered = plan(hall.id, tables)
    expect(offered?.area).toBe(hall)
    expect(offered?.tables.map(({ name }) => name)).toEqual(["1", "2"])
    expect(
      offered?.tables.filter(standsOnPlan(hall)).map(({ name }) => name)
    ).toEqual(["1"])
  })

  test("a table placed past the walls of a room made smaller stands off it, listed with the unplaced", () => {
    const onPlan = standsOnPlan(hall)
    expect([placed, corner, pastWall, unplaced].map(onPlan)).toEqual([
      true,
      true,
      false,
      false,
    ])
    // Its area offers no plan of it alone.
    expect(plan(hall.id, [pastWall, unplaced])).toBeUndefined()
  })

  test("is not offered for everything, no table, or an area with no table placed", () => {
    expect(plan("all", tables)).toBeUndefined()
    expect(plan("noTable", tables)).toBeUndefined()
    expect(plan(terrace.id, tables)).toBeUndefined()
    expect(plan(hall.id, [unplaced])).toBeUndefined()
  })

  test("the grid or plan a device chose is written and read back as it was", () => {
    const codec = jsonCodec(TablesViewSchema)
    for (const view of ["grid", "plan"] as const) {
      expect(z.decode(codec, z.encode(codec, view))).toBe(view)
    }
  })
})
