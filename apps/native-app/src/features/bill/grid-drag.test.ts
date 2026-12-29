import { describe, expect, test } from "vitest"
import {
  brickGrid,
  followOrder,
  gridHeight,
  landingIndex,
  movedOrder,
  slotPosition,
} from "./grid-drag.ts"

/** Three bricks of 100 × 50 a row: a step of 108 across and 58 down. */
const grid = brickGrid({ width: 316, columns: 3, aspectRatio: 2 })

describe("the grid's geometry", () => {
  test("the bricks and their gaps fill the width", () => {
    expect(grid).toEqual({ columns: 3, brickWidth: 100, brickHeight: 50 })
    expect(slotPosition(grid, 0)).toEqual({ x: 0, y: 0 })
    expect(slotPosition(grid, 2)).toEqual({ x: 216, y: 0 })
    expect(slotPosition(grid, 4)).toEqual({ x: 108, y: 58 })
  })

  test("the height covers a started row", () => {
    expect(gridHeight(grid, 0)).toBe(0)
    expect(gridHeight(grid, 3)).toBe(50)
    expect(gridHeight(grid, 4)).toBe(108)
  })
})

describe("where a dragged brick lands", () => {
  test("a brick standing in a slot lands on it", () => {
    for (let index = 0; index < 7; index++)
      expect(landingIndex(grid, slotPosition(grid, index), 7)).toBe(index)
  })

  test("a neighbour is passed once the brick covers more than half of its slot", () => {
    expect(landingIndex(grid, { x: 53, y: 0 }, 7)).toBe(0)
    expect(landingIndex(grid, { x: 55, y: 0 }, 7)).toBe(1)
    expect(landingIndex(grid, { x: 0, y: 28 }, 7)).toBe(0)
    expect(landingIndex(grid, { x: 0, y: 30 }, 7)).toBe(3)
  })

  test("past an edge it stays in the grid, and past the end it is the last", () => {
    expect(landingIndex(grid, { x: -300, y: -300 }, 7)).toBe(0)
    expect(landingIndex(grid, { x: 900, y: 0 }, 7)).toBe(2)
    expect(landingIndex(grid, { x: 216, y: 116 }, 7)).toBe(6)
    expect(landingIndex(grid, { x: 0, y: 900 }, 7)).toBe(6)
  })
})

describe("the order after a move", () => {
  test("the others close up behind the moved one, either way", () => {
    expect(movedOrder(["a", "b", "c", "d"], "a", 2)).toEqual([
      "b",
      "c",
      "a",
      "d",
    ])
    expect(movedOrder(["a", "b", "c", "d"], "d", 0)).toEqual([
      "d",
      "a",
      "b",
      "c",
    ])
    expect(movedOrder(["a", "b"], "b", 1)).toEqual(["a", "b"])
  })

  test("an item gone meanwhile leaves the order and a new one ends it", () => {
    expect(followOrder(["c", "a", "b"], ["a", "c", "d"])).toEqual([
      "c",
      "a",
      "d",
    ])
  })
})
