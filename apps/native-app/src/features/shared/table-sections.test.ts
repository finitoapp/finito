import { AreaId } from "@payky/core/modules/area/area-types"
import { TableId } from "@payky/core/modules/table/table-types"
import { describe, expect, test } from "vitest"
import { swapped, tableSections } from "./table-sections.ts"

const hall = AreaId.parse("hallAAAAAAAAAAAAAAAAAA")
const terrace = AreaId.parse("terraceAAAAAAAAAAAAAAA")
const gone = AreaId.parse("goneAAAAAAAAAAAAAAAAAA")
const areas = [
  { id: hall, name: "Sál" },
  { id: terrace, name: "Terasa" },
]
const table = (name: string, areaId: AreaId | null) => ({ name, areaId })
const sectionNames = (sections: ReturnType<typeof tableSections>) =>
  sections.map((section) => [
    section.area?.id ?? null,
    section.tables.map((each) => each.name),
  ])

describe("the sections of tables and areas (catalog/0013)", () => {
  test("lists every area in its order, an empty one included, and the tables in no area last", () => {
    expect(
      sectionNames(
        tableSections({
          areas,
          tables: [
            table("Stůl 1", hall),
            table("Bar", null),
            table("Orphan", gone),
            table("Stůl 2", hall),
          ],
          search: "",
        })
      )
    ).toEqual([
      [hall, ["Stůl 1", "Stůl 2"]],
      [terrace, []],
      [null, ["Bar", "Orphan"]],
    ])
  })

  test("leaves out the tables in no area while there are none, unless there are no areas", () => {
    expect(
      sectionNames(
        tableSections({ areas, tables: [table("T1", terrace)], search: "" })
      )
    ).toEqual([
      [hall, []],
      [terrace, ["T1"]],
    ])
    expect(
      sectionNames(tableSections({ areas: [], tables: [], search: "" }))
    ).toEqual([[null, []]])
  })

  test("a search keeps the matching tables, case and diacritics aside, and only their sections", () => {
    expect(
      sectionNames(
        tableSections({
          areas,
          tables: [table("Stůl 1", hall), table("Bar", null)],
          search: " STUL ",
        })
      )
    ).toEqual([[hall, ["Stůl 1"]]])
  })
})

describe("a move up or down", () => {
  test("swaps the two and keeps the rest in place", () => {
    const [a, b, c, d] = [
      TableId.parse("aAAAAAAAAAAAAAAAAAAAAA"),
      TableId.parse("bAAAAAAAAAAAAAAAAAAAAA"),
      TableId.parse("cAAAAAAAAAAAAAAAAAAAAA"),
      TableId.parse("dAAAAAAAAAAAAAAAAAAAAA"),
    ] as const
    expect(swapped([a, b, c, d], d, b)).toEqual([a, d, c, b])
    expect(swapped([a, b], a, b)).toEqual([b, a])
  })
})
