import { describe, expect, test } from "vitest"

import { createRowId } from "../shared/evolu-utils.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { OfferRow } from "./offer.ts"
import { isOfferLive, moveSortOrders } from "./offer-utils.ts"

const now = 1_000_000

const offer = (
  name: string,
  values: Partial<Omit<OfferRow, "id">> = {}
): OfferRow => ({
  id: createRowId<"Offer">(),
  name: NonEmptyString255(name),
  status: "published",
  validFrom: null,
  validTo: null,
  ...values,
})

describe("isOfferLive", () => {
  test("holds from validFrom to validTo, both included", () => {
    const windowed = offer("lunch", {
      validFrom: TimestampMs(now),
      validTo: TimestampMs(now + 10),
    })

    expect(isOfferLive(windowed, now - 1)).toBe(false)
    expect(isOfferLive(windowed, now)).toBe(true)
    expect(isOfferLive(windowed, now + 10)).toBe(true)
    expect(isOfferLive(windowed, now + 11)).toBe(false)
  })

  test("an open bound never ends it, a draft is never live", () => {
    expect(isOfferLive(offer("menu"), now)).toBe(true)
    expect(isOfferLive(offer("menu", { status: "draft" }), now)).toBe(false)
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
