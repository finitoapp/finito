import { createIdFromString } from "@evolu/common"
import type { PlanTable } from "@payky/core/modules/area/area-plan-utils"
import { describe, expect, test } from "vitest"
import {
  alignTables,
  distributeTables,
  itemAt,
  nextTableName,
  resizeBox,
  turnBox,
} from "./plan-editing.ts"

const table = (
  key: string,
  values: Partial<Omit<PlanTable, "id">> = {}
): PlanTable => ({
  id: createIdFromString<"Table">(key),
  name: key,
  shape: null,
  seatCount: null,
  planX: null,
  planY: null,
  planW: 2,
  planH: 2,
  ...values,
})

const room = { planWidth: 20, planHeight: 14 }

describe("itemAt", () => {
  const zone = {
    id: createIdFromString<"AreaElement">("zone"),
    planX: 0,
    planY: 0,
    planW: 6,
    planH: 2,
  }
  const lower = table("a", { planX: 1, planY: 1 })
  const upper = table("b", { planX: 2, planY: 1 })

  test("hits the topmost table, then an element, and nothing on the floor", () => {
    expect(itemAt({ x: 2.5, y: 2 }, [lower, upper], [zone])).toEqual({
      kind: "table",
      id: upper.id,
    })
    expect(itemAt({ x: 5.5, y: 0.5 }, [lower, upper], [zone])).toEqual({
      kind: "element",
      id: zone.id,
    })
    expect(itemAt({ x: 10, y: 10 }, [lower, upper], [zone])).toBeNull()
  })

  test("never hits a table not placed", () => {
    expect(itemAt({ x: 0, y: 0 }, [table("c")], [])).toBeNull()
  })
})

describe("resizeBox", () => {
  const box = { x: 4, y: 4, w: 4, h: 2 }

  test("holds the opposite corner and keeps whole cells, at least one", () => {
    expect(
      resizeBox({
        box,
        corner: "bottomRight",
        delta: { x: 1.4, y: 0.6 },
        square: false,
        room,
      })
    ).toEqual({ x: 4, y: 4, w: 5, h: 3 })
    expect(
      resizeBox({
        box,
        corner: "topLeft",
        delta: { x: 10, y: 10 },
        square: false,
        room,
      })
    ).toEqual({ x: 7, y: 5, w: 1, h: 1 })
  })

  test("stops at the walls", () => {
    expect(
      resizeBox({
        box,
        corner: "topLeft",
        delta: { x: -10, y: -10 },
        square: false,
        room,
      })
    ).toEqual({ x: 0, y: 0, w: 8, h: 6 })
    expect(
      resizeBox({
        box,
        corner: "bottomRight",
        delta: { x: 30, y: 30 },
        square: false,
        room,
      })
    ).toEqual({ x: 4, y: 4, w: 16, h: 10 })
  })

  test("keeps a square or round table square", () => {
    expect(
      resizeBox({
        box: { x: 4, y: 4, w: 3, h: 3 },
        corner: "bottomLeft",
        delta: { x: -2, y: 0 },
        square: true,
        room,
      })
    ).toEqual({ x: 3, y: 4, w: 4, h: 4 })
  })

  test("never cuts a box already past the wall to it", () => {
    const past = { x: 18, y: 12, w: 4, h: 2 }
    expect(
      resizeBox({
        box: past,
        corner: "bottomRight",
        delta: { x: 0.01, y: 0 },
        square: false,
        room,
      })
    ).toEqual(past)
    expect(
      resizeBox({
        box: past,
        corner: "bottomRight",
        delta: { x: 5, y: 5 },
        square: false,
        room,
      })
    ).toEqual(past)
    expect(
      resizeBox({
        box: past,
        corner: "bottomRight",
        delta: { x: -1, y: 0 },
        square: false,
        room,
      })
    ).toEqual({ ...past, w: 3 })
  })
})

describe("turnBox", () => {
  test("turns a table about its centre, and turning it back undoes it", () => {
    const box = { x: 5, y: 5, w: 3, h: 2 }
    const turned = turnBox(box, room)
    expect(turned).toEqual({ x: 5, y: 5, w: 2, h: 3 })
    expect(turnBox(turned, room)).toEqual(box)
    expect(turnBox({ x: 5, y: 5, w: 6, h: 2 }, room)).toEqual({
      x: 7,
      y: 3,
      w: 2,
      h: 6,
    })
  })

  test("keeps an edge on its wall, so turning twice returns there too", () => {
    const top = { x: 5, y: 0, w: 6, h: 2 }
    expect(turnBox(top, room)).toEqual({ x: 7, y: 0, w: 2, h: 6 })
    expect(turnBox(turnBox(top, room), room)).toEqual(top)
    const corner = { x: 14, y: 12, w: 6, h: 2 }
    expect(turnBox(corner, room)).toEqual({ x: 18, y: 8, w: 2, h: 6 })
    expect(turnBox(turnBox(corner, room), room)).toEqual(corner)
  })
})

describe("alignTables and distributeTables", () => {
  const a = table("a", { planX: 1, planY: 1 })
  const b = table("b", { planX: 5, planY: 3, planW: 4 })
  const c = table("c", { planX: 12, planY: 6 })

  test("lines tables up on an edge or a centre line, moving only those off it", () => {
    expect(alignTables([a, b, c], "top")).toEqual([
      { id: b.id, planX: 5, planY: 1 },
      { id: c.id, planX: 12, planY: 1 },
    ])
    expect(alignTables([a, b, c], "right")).toEqual([
      { id: a.id, planX: 12, planY: 1 },
      { id: b.id, planX: 10, planY: 3 },
    ])
    // The box around them runs 1–14 across, so its centre is 7.5.
    expect(alignTables([a, b, c], "centre")).toEqual([
      { id: a.id, planX: 7, planY: 1 },
      { id: b.id, planX: 6, planY: 3 },
      { id: c.id, planX: 7, planY: 6 },
    ])
    expect(alignTables([a, table("d")], "left")).toEqual([])
  })

  test("spreads tables evenly between the first and the last, which stay", () => {
    // 1–14 holds 8 cells of tables, so each of the two gaps is 2.5.
    expect(distributeTables([c, a, b], "horizontal")).toEqual([
      { id: b.id, planX: 6, planY: 3 },
    ])
    expect(distributeTables([a, b], "vertical")).toEqual([])
  })
})

describe("nextTableName", () => {
  test("numbers a new table one past the highest number after the prefix", () => {
    expect(
      nextTableName("Stůl", ["Stůl 1", "stůl 10 ", "Stůl 2", "Bar 40", "T5"])
    ).toBe("Stůl 11")
    expect(nextTableName("Stůl", [])).toBe("Stůl 1")
  })
})
