import { describe, expect, test } from "vitest"

import { createRowId } from "../shared/evolu-utils.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { OfferRow } from "./offer.ts"
import {
  isOfferLive,
  moveSortOrders,
  offerCatalogItemIds,
  offerGroup,
  offerValidityPreset,
  repeatTomorrowShiftDays,
} from "./offer-utils.ts"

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

describe("offerGroup", () => {
  test("files an offer as live, scheduled, draft or past", () => {
    const group = (values: Partial<Omit<OfferRow, "id">>) =>
      offerGroup(offer("lunch", values), now)
    const before = TimestampMs(now - 1)
    const after = TimestampMs(now + 1)

    expect([
      group({}),
      group({ validFrom: before, validTo: after }),
      group({ validFrom: after }),
      group({ status: "draft" }),
      group({ status: "draft", validFrom: after }),
      group({ validTo: before }),
      group({ status: "draft", validTo: before }),
    ]).toEqual(["live", "live", "scheduled", "draft", "draft", "past", "past"])
  })
})

describe("offerValidityPreset", () => {
  // Prague is the test TZ; 2 December 2026 is a Wednesday.
  const local = (month: number, day: number, hours: number, minutes: number) =>
    new Date(2026, month - 1, day, hours, minutes).getTime()
  const wednesday = local(12, 2, 14, 30)

  test("sets whole days on the device clock, from 00:00 to 23:59", () => {
    expect(offerValidityPreset("none", wednesday)).toEqual({
      validFrom: null,
      validTo: null,
    })
    expect(offerValidityPreset("today", wednesday)).toEqual({
      validFrom: local(12, 2, 0, 0),
      validTo: local(12, 2, 23, 59),
    })
    expect(offerValidityPreset("tomorrow", wednesday)).toEqual({
      validFrom: local(12, 3, 0, 0),
      validTo: local(12, 3, 23, 59),
    })
    expect(offerValidityPreset("thisWeek", wednesday)).toEqual({
      validFrom: local(12, 2, 0, 0),
      validTo: local(12, 6, 23, 59),
    })
  })

  test("ends this week on Sunday, which is the last day of an ISO week", () => {
    expect(offerValidityPreset("thisWeek", local(12, 6, 9, 0))).toEqual({
      validFrom: local(12, 6, 0, 0),
      validTo: local(12, 6, 23, 59),
    })
  })

  test("tomorrow keeps its 00:00 and 23:59 across a DST change", () => {
    expect(offerValidityPreset("tomorrow", local(3, 28, 12, 0))).toEqual({
      validFrom: local(3, 29, 0, 0),
      validTo: local(3, 29, 23, 59),
    })
  })
})

describe("repeatTomorrowShiftDays", () => {
  // Prague is the test TZ; it moves its clocks forward on 29 March 2026.
  const local = (month: number, day: number, hours: number, minutes: number) =>
    TimestampMs(new Date(2026, month - 1, day, hours, minutes).getTime())

  test("moves the start's day to tomorrow, at least one day, across a DST change", () => {
    const now = local(3, 28, 15, 0)
    // Last week's menu: a week and a day ahead, to tomorrow.
    expect(
      repeatTomorrowShiftDays(
        { validFrom: local(3, 21, 11, 0), validTo: local(3, 21, 14, 0) },
        now
      )
    ).toBe(8)
    // Today's: one day, though tomorrow is 23 hours long.
    expect(
      repeatTomorrowShiftDays(
        { validFrom: local(3, 28, 0, 0), validTo: local(3, 28, 23, 59) },
        local(3, 28, 23, 30)
      )
    ).toBe(1)
    // A menu already ahead: to its next day.
    expect(
      repeatTomorrowShiftDays(
        { validFrom: local(4, 2, 0, 0), validTo: null },
        now
      )
    ).toBe(1)
  })

  test("counts from the end when only it is set, and nothing with no validity", () => {
    const now = local(12, 2, 9, 0)
    expect(
      repeatTomorrowShiftDays(
        { validFrom: null, validTo: local(11, 30, 23, 59) },
        now
      )
    ).toBe(3)
    expect(
      repeatTomorrowShiftDays({ validFrom: null, validTo: null }, now)
    ).toBeNull()
  })
})

describe("offerCatalogItemIds", () => {
  test("collects the catalog items the lines were copied from", () => {
    const soup = createRowId<"CatalogItem">()
    const goulash = createRowId<"CatalogItem">()

    expect(
      offerCatalogItemIds({
        sections: [
          { lines: [{ catalogItemId: soup }, { catalogItemId: null }] },
          { lines: [] },
          { lines: [{ catalogItemId: goulash }, { catalogItemId: soup }] },
        ],
      })
    ).toEqual(new Set([soup, goulash]))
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
