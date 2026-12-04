import { describe, expect, test } from "vitest"
import {
  cacheQueryByLimit,
  moveSortOrders,
  runMutationWithCompletion,
} from "./evolu-utils.ts"
import { NonNegativeInteger } from "./schema.ts"

describe("runMutationWithCompletion", () => {
  test("resolves with the mutation's result once onComplete fires", async () => {
    const result = await runMutationWithCompletion((options) => {
      options.onComplete?.()
      return "mutated"
    })

    expect(result).toBe("mutated")
  })

  test("waits for onComplete before resolving", async () => {
    let resolved = false

    const promise = runMutationWithCompletion((options) => {
      setTimeout(() => options.onComplete?.(), 0)
      return "mutated"
    }).then((result) => {
      resolved = true
      return result
    })

    expect(resolved).toBe(false)
    await expect(promise).resolves.toBe("mutated")
    expect(resolved).toBe(true)
  })
})

describe("cacheQueryByLimit", () => {
  test("builds each limit's query once and hands back the same one", () => {
    const built: number[] = []
    const query = cacheQueryByLimit((limit: number) => {
      built.push(limit)
      return `select ${limit}`
    })

    expect([query(21), query(21), query(41), query(21)]).toEqual([
      "select 21",
      "select 21",
      "select 41",
      "select 21",
    ])
    expect(built).toEqual([21, 41])
  })
})

describe("moveSortOrders", () => {
  const rows = (...sortOrders: ReadonlyArray<number>) =>
    sortOrders.map((sortOrder, index) => ({
      id: `row${index}`,
      sortOrder: NonNegativeInteger(sortOrder),
    }))

  test("swaps a row with its neighbour", () => {
    expect(moveSortOrders(rows(0, 1, 2), "row1", "up")).toEqual([
      { id: "row1", sortOrder: 0 },
      { id: "row0", sortOrder: 1 },
    ])
    expect(moveSortOrders(rows(0, 1, 2), "row1", "down")).toEqual([
      { id: "row2", sortOrder: 1 },
      { id: "row1", sortOrder: 2 },
    ])
  })

  test("writes nothing at an edge or for a row not there", () => {
    expect(moveSortOrders(rows(0, 1), "row0", "up")).toEqual([])
    expect(moveSortOrders(rows(0, 1), "row1", "down")).toEqual([])
    expect(moveSortOrders(rows(0, 1), "gone", "down")).toEqual([])
  })

  test("renumbers past a gap or a tie, which a swap of values would keep", () => {
    expect(moveSortOrders(rows(4, 4), "row1", "up")).toEqual([
      { id: "row1", sortOrder: 0 },
      { id: "row0", sortOrder: 1 },
    ])
  })
})
