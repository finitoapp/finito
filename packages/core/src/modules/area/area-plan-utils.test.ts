import { describe, expect, test } from "vitest"

import { createRowId } from "../shared/evolu-utils.ts"
import type { TableShape } from "../table/table-types.ts"
import {
  arrangeTables,
  chairPositions,
  checkAreaPlan,
  defaultTableSize,
  numberTableNames,
  type PlanElement,
  type PlanTable,
  planIssueLevels,
  snapToRoom,
  tableSize,
  tablesInReadingOrder,
  turnedTableSize,
} from "./area-plan-utils.ts"

const planTable = (
  name: string,
  values: Partial<Omit<PlanTable, "id" | "name">> = {}
): PlanTable => ({
  id: createRowId<"Table">(),
  name,
  shape: null,
  seatCount: null,
  planX: null,
  planY: null,
  planW: null,
  planH: null,
  ...values,
})

const placed = (
  name: string,
  shape: TableShape,
  [planX, planY, planW, planH]: readonly [number, number, number, number]
): PlanTable => planTable(name, { shape, planX, planY, planW, planH })

const zone = (planX: number, planY: number, planW: number, planH: number) =>
  ({
    id: createRowId<"AreaElement">(),
    planX,
    planY,
    planW,
    planH,
  }) satisfies PlanElement

const room = { planWidth: 20, planHeight: 14 }

describe("defaultTableSize", () => {
  test.each([
    ["square", 1, 2, 2],
    ["square", 2, 2, 2],
    ["square", 4, 3, 3],
    ["square", null, 3, 3],
    [null, 2, 2, 2],
    ["round", 2, 2, 2],
    ["round", 4, 3, 3],
    ["round", 6, 4, 4],
    ["round", 8, 5, 5],
    ["round", 12, 5, 5],
    ["round", null, 3, 3],
    ["rect", 2, 4, 2],
    ["rect", 4, 4, 2],
    ["rect", 5, 6, 2],
    ["rect", 6, 6, 2],
    ["rect", 8, 8, 2],
    ["rect", 10, 10, 2],
    ["rect", null, 4, 2],
  ] as const)(
    "a %s table for %s seats is %i × %i cells",
    (shape, seats, w, h) => {
      expect(defaultTableSize(shape, seats)).toEqual({ w, h })
    }
  )
})

describe("tableSize", () => {
  test("takes the table's own size and the default for a side it has none of", () => {
    expect(
      tableSize({ shape: "rect", seatCount: 6, planW: null, planH: null })
    ).toEqual({ w: 6, h: 2 })
    expect(
      tableSize({ shape: "rect", seatCount: 6, planW: 7, planH: null })
    ).toEqual({ w: 7, h: 2 })
  })

  test("turns a table by swapping its width and depth", () => {
    expect(
      turnedTableSize({ shape: "rect", seatCount: 6, planW: null, planH: null })
    ).toEqual({ w: 2, h: 6 })
  })
})

describe("chairPositions", () => {
  test("seats a round table evenly around it, clockwise from the top", () => {
    const chairs = chairPositions("round", { w: 3, h: 3 }, 4)
    const expected = [
      { x: 1.5, y: -0.5 },
      { x: 3.5, y: 1.5 },
      { x: 1.5, y: 3.5 },
      { x: -0.5, y: 1.5 },
    ]
    expect(chairs).toHaveLength(4)
    chairs.forEach((chair, index) => {
      expect(chair.x).toBeCloseTo(expected[index]?.x ?? Number.NaN)
      expect(chair.y).toBeCloseTo(expected[index]?.y ?? Number.NaN)
    })
  })

  test("seats a square table in turn top, bottom, left and right", () => {
    expect(chairPositions("square", { w: 3, h: 3 }, 5)).toEqual([
      { x: 1, y: -0.5 },
      { x: 2, y: -0.5 },
      { x: 1.5, y: 3.5 },
      { x: -0.5, y: 1.5 },
      { x: 3.5, y: 1.5 },
    ])
    expect(chairPositions(null, { w: 2, h: 2 }, 2)).toEqual([
      { x: 1, y: -0.5 },
      { x: 1, y: 2.5 },
    ])
  })

  test("seats a rect table along its long sides first and at its ends from six seats", () => {
    expect(chairPositions("rect", { w: 4, h: 2 }, 4)).toEqual([
      { x: 4 / 3, y: -0.5 },
      { x: 8 / 3, y: -0.5 },
      { x: 4 / 3, y: 2.5 },
      { x: 8 / 3, y: 2.5 },
    ])
    expect(chairPositions("rect", { w: 6, h: 2 }, 5)).toEqual([
      { x: 1.5, y: -0.5 },
      { x: 3, y: -0.5 },
      { x: 4.5, y: -0.5 },
      { x: 2, y: 2.5 },
      { x: 4, y: 2.5 },
    ])
    expect(chairPositions("rect", { w: 2, h: 6 }, 6)).toEqual([
      { x: 1, y: -0.5 },
      { x: 1, y: 6.5 },
      { x: -0.5, y: 2 },
      { x: -0.5, y: 4 },
      { x: 2.5, y: 2 },
      { x: 2.5, y: 4 },
    ])
  })

  test("draws no chairs for a table without a seat count", () => {
    expect(chairPositions("round", { w: 3, h: 3 }, null)).toEqual([])
    expect(chairPositions("rect", { w: 4, h: 2 }, null)).toEqual([])
  })
})

describe("checkAreaPlan", () => {
  test("reports overlapping tables as errors and touching ones not at all", () => {
    const a = placed("1", "square", [0, 0, 3, 3])
    const b = placed("2", "square", [2, 2, 3, 3])
    const c = placed("3", "square", [5, 0, 2, 2])

    const issues = checkAreaPlan({ room, tables: [a, b, c], elements: [] })

    expect(issues).toEqual([{ type: "tablesOverlap", tableIds: [a.id, b.id] }])
    expect(planIssueLevels.tablesOverlap).toBe("error")
  })

  test("checks round tables as circles", () => {
    const big = placed("Round", "round", [0, 0, 10, 10])
    const corner = placed("Corner", "square", [9, 9, 2, 2])
    const left = placed("Left", "round", [14, 0, 2, 2])
    const right = placed("Right", "round", [15, 0, 2, 2])
    const joinedA = placed("Joined A", "round", [14, 4, 2, 2])
    const joinedB = placed("Joined B", "round", [16, 4, 2, 2])

    expect(
      checkAreaPlan({
        room,
        tables: [big, corner, left, right, joinedA, joinedB],
        elements: [],
      })
    ).toEqual([
      // Their boxes overlap, the circle does not reach the square's corner.
      { type: "narrowPassage", tableIds: [big.id, corner.id], gapCm: 33 },
      { type: "tablesOverlap", tableIds: [left.id, right.id] },
    ])
  })

  test("warns of a passage under 60 cm between tables that do not touch", () => {
    const a = placed("1", "square", [0, 0, 2, 2])
    const near = placed("2", "rect", [3, 0, 4, 2])
    const far = placed("3", "square", [9, 0, 2, 2])

    expect(
      checkAreaPlan({ room, tables: [a, near, far], elements: [] })
    ).toEqual([{ type: "narrowPassage", tableIds: [a.id, near.id], gapCm: 50 }])
    expect(planIssueLevels.narrowPassage).toBe("warning")
  })

  test("reports a table that reaches past the walls, by how far", () => {
    const outside = placed("1", "square", [18, 0, 3, 3])
    const inside = placed("2", "round", [17, 11, 3, 3])

    expect(
      checkAreaPlan({ room, tables: [outside, inside], elements: [] })
    ).toEqual([
      { type: "tableOutsideRoom", tableId: outside.id, overflowCm: 50 },
    ])
    expect(planIssueLevels.tableOutsideRoom).toBe("error")
  })

  test("reports a table standing on an element", () => {
    const bar = zone(0, 0, 8, 2)
    const onBar = placed("1", "square", [6, 1, 2, 2])
    const clear = placed("2", "square", [10, 0, 2, 2])

    expect(
      checkAreaPlan({ room, tables: [onBar, clear], elements: [bar] })
    ).toEqual([
      { type: "tableOverlapsElement", tableId: onBar.id, elementId: bar.id },
    ])
  })

  test("reports tables of the area sharing a name, placed or not, case and spaces aside", () => {
    const first = placed("Stůl 1", "square", [0, 0, 2, 2])
    const unplaced = planTable(" stůl 1 ")
    const other = planTable("Stůl 2")

    expect(
      checkAreaPlan({ room, tables: [first, unplaced, other], elements: [] })
    ).toEqual([
      {
        type: "duplicateTableName",
        tableIds: [first.id, unplaced.id],
        name: "Stůl 1",
      },
    ])
    expect(planIssueLevels.duplicateTableName).toBe("error")
  })

  test("leaves tables without a place out of the geometry", () => {
    expect(
      checkAreaPlan({
        room: { planWidth: 1, planHeight: 1 },
        tables: [planTable("1"), planTable("2")],
        elements: [],
      })
    ).toEqual([])
  })
})

describe("arrangeTables", () => {
  test("places tables in rows from the top left with a cell for chairs around each", () => {
    const tables = [
      planTable("1", { seatCount: 2 }),
      planTable("2", { seatCount: 2 }),
      planTable("3", { seatCount: 2 }),
    ]

    expect(
      arrangeTables({
        room: { planWidth: 10, planHeight: 10 },
        tables,
        placedTables: [],
        elements: [],
      })
    ).toEqual({
      placements: [
        { id: tables[0]?.id, planX: 1, planY: 1 },
        { id: tables[1]?.id, planX: 5, planY: 1 },
        { id: tables[2]?.id, planX: 1, planY: 5 },
      ],
      unplaced: [],
    })
  })

  test("keeps clear of placed tables and elements, and moves a table it is given again", () => {
    const standing = placed("Standing", "square", [1, 1, 2, 2])
    const moved = placed("Moved", "square", [10, 10, 2, 2])
    const fresh = planTable("Fresh", { seatCount: 2 })

    expect(
      arrangeTables({
        room,
        tables: [fresh, moved],
        placedTables: [standing, moved],
        elements: [zone(4, 0, 2, 4)],
      })
    ).toEqual({
      placements: [
        { id: fresh.id, planX: 7, planY: 1 },
        { id: moved.id, planX: 11, planY: 1 },
      ],
      unplaced: [],
    })
  })

  test("returns the tables that do not fit", () => {
    const table = planTable("1", { seatCount: 2 })

    expect(
      arrangeTables({
        room: { planWidth: 3, planHeight: 3 },
        tables: [table],
        placedTables: [],
        elements: [],
      })
    ).toEqual({ placements: [], unplaced: [table.id] })
  })
})

describe("numbering", () => {
  test("names tables in the order tapped from the prefix and start", () => {
    const [a, b, c] = [
      createRowId<"Table">(),
      createRowId<"Table">(),
      createRowId<"Table">(),
    ]

    expect(
      numberTableNames({ ids: [c, a, b], prefix: "Stůl ", start: 1 })
    ).toEqual([
      { id: c, name: "Stůl 1" },
      { id: a, name: "Stůl 2" },
      { id: b, name: "Stůl 3" },
    ])
    expect(numberTableNames({ ids: [a, b], prefix: "", start: 10 })).toEqual([
      { id: a, name: "10" },
      { id: b, name: "11" },
    ])
  })

  test("orders placed tables left to right, top to bottom", () => {
    const t1 = placed("1", "round", [1, 1, 4, 4])
    const t2 = placed("2", "square", [7, 2, 3, 3])
    const t3 = placed("3", "rect", [11, 2, 6, 3])
    const t4 = placed("4", "round", [1, 8, 4, 4])
    const t5 = placed("5", "square", [7, 8, 3, 3])
    const t6 = placed("6", "square", [13, 9, 2, 2])
    const t7 = placed("7", "rect", [2, 15, 9, 3])
    const t8 = placed("8", "round", [12, 14, 4, 4])

    expect(
      tablesInReadingOrder([t8, planTable("9"), t3, t6, t1, t7, t5, t2, t4])
    ).toEqual([t1, t2, t3, t4, t5, t6, t7, t8].map((table) => table.id))
  })
})

describe("snapToRoom", () => {
  test("rounds to the grid and keeps what is dragged inside the room", () => {
    const size = { w: 2, h: 2 }
    const small = { planWidth: 10, planHeight: 10 }

    expect(snapToRoom({ x: 3.4, y: 2.6 }, size, small)).toEqual({ x: 3, y: 3 })
    expect(snapToRoom({ x: -1.2, y: 12 }, size, small)).toEqual({ x: 0, y: 8 })
    expect(snapToRoom({ x: 5, y: 5 }, { w: 12, h: 2 }, small)).toEqual({
      x: 0,
      y: 5,
    })
  })
})
