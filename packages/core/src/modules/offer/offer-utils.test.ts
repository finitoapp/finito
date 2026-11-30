import { describe, expect, test } from "vitest"

import { createRowId } from "../shared/evolu-utils.ts"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { OfferLineRow, OfferRow, OfferSectionRow } from "./offer.ts"
import type { OfferLineAvailability } from "./offer-types.ts"
import { isOfferLive, moveSortOrders, toPublicOffers } from "./offer-utils.ts"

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

const section = (
  name: string,
  offerRow: OfferRow,
  sortOrder: number
): OfferSectionRow => ({
  id: createRowId<"OfferSection">(),
  offerId: offerRow.id,
  name: NonEmptyString255(name),
  sortOrder: NonNegativeInteger(sortOrder),
})

const line = (
  name: string,
  sectionRow: OfferSectionRow,
  sortOrder: number,
  availability: OfferLineAvailability | null = null
): OfferLineRow => ({
  id: createRowId<"OfferLine">(),
  offerSectionId: sectionRow.id,
  catalogItemId: null,
  name: NonEmptyString255(name),
  description: null,
  currency: "CZK",
  unitAmount: Integer(12_900),
  availability,
  sortOrder: NonNegativeInteger(sortOrder),
  libraryProductId: null,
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

describe("toPublicOffers", () => {
  test("orders the live offers by their end, open-ended last, then by name in any case", () => {
    const offers = [
      offer("Breakfast"),
      offer("all day"),
      offer("weekly", { validTo: TimestampMs(now + 100) }),
      offer("lunch", { validTo: TimestampMs(now + 10) }),
      offer("draft", { status: "draft" }),
      offer("expired", { validTo: TimestampMs(now - 1) }),
      offer("upcoming", { validFrom: TimestampMs(now + 1) }),
    ]

    expect(
      toPublicOffers({ offers, sections: [], lines: [] }, now).map(
        ({ name }) => name
      )
    ).toEqual(["lunch", "weekly", "all day", "Breakfast"])
  })

  test("orders sections and lines, drops hidden lines and the sections they empty", () => {
    const menu = offer("menu")
    const mains = section("mains", menu, 1)
    const soups = section("soups", menu, 0)
    const desserts = section("desserts", menu, 2)
    const empty = section("empty", menu, 3)

    expect(
      toPublicOffers(
        {
          offers: [menu],
          sections: [mains, desserts, soups, empty],
          lines: [
            line("goulash", mains, 1, "soldOut"),
            line("schnitzel", mains, 0),
            line("broth", soups, 0),
            line("secret", mains, 2, "hidden"),
            line("strudel", desserts, 0, "hidden"),
          ],
        },
        now
      )
    ).toMatchObject([
      {
        name: "menu",
        sections: [
          { name: "soups", lines: [{ name: "broth", soldOut: false }] },
          {
            name: "mains",
            lines: [
              { name: "schnitzel", soldOut: false },
              { name: "goulash", soldOut: true },
            ],
          },
        ],
      },
    ])
  })

  test("never reaches the children of a parent left out as deleted", () => {
    const menu = offer("menu")
    const deletedOffer = offer("deleted")
    const soups = section("soups", menu, 0)
    const deletedSection = section("gone", menu, 1)
    const orphanSection = section("orphan", deletedOffer, 0)

    const [publicMenu, ...rest] = toPublicOffers(
      {
        offers: [menu],
        sections: [soups, orphanSection],
        lines: [
          line("broth", soups, 0),
          line("orphanLine", deletedSection, 0),
          line("orphanSectionLine", orphanSection, 0),
        ],
      },
      now
    )

    expect(rest).toEqual([])
    expect(publicMenu?.sections).toEqual([
      {
        id: soups.id,
        name: soups.name,
        lines: [
          {
            id: expect.any(String),
            name: "broth",
            description: null,
            currency: "CZK",
            unitAmount: 12_900,
            soldOut: false,
            libraryProductId: null,
          },
        ],
      },
    ])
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
