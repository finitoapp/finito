import { describe, expect, test } from "vitest"
import {
  cacheQuery,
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

describe("cacheQuery", () => {
  test("builds each argument list's query once and hands back the same one", () => {
    const built: string[] = []
    const query = cacheQuery((id: string, limit: number) => {
      built.push(`${id}:${limit}`)
      return `select ${id} ${limit}`
    })

    expect([
      query("a", 21),
      query("a", 21),
      query("b", 21),
      query("a", 41),
    ]).toEqual(["select a 21", "select a 21", "select b 21", "select a 41"])
    expect(built).toEqual(["a:21", "b:21", "a:41"])
  })

  test("drops the least recently used argument list past its size", () => {
    const built: number[] = []
    const query = cacheQuery((n: number) => {
      built.push(n)
      return n
    })
    for (let n = 0; n < 33; n++) query(n)
    query(1)
    query(33)
    query(1)
    query(0)

    expect(built.slice(33)).toEqual([33, 0])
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
