import {
  createOwnerSecret,
  createRandomBytes,
  createSharedOwner,
  testCreateRun,
} from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createQuery } from "../../evolu/schema.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import { Integer, NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import {
  addOfferLines,
  addOfferSection,
  createOffer,
  deleteOffer,
  deleteOfferLine,
  deleteOfferSection,
  duplicateOffer,
  moveOfferLine,
  moveOfferSection,
  renameOfferSection,
  updateOffer,
  updateOfferLine,
} from "./offer-actions.ts"
import { deriveOfferOwner } from "./offer-owner.ts"
import {
  offerDetailQuery,
  offerOwnerVersionQuery,
  offersQuery,
} from "./offer-queries.ts"
import type { OfferId } from "./offer-types.ts"

const name = NonEmptyString255

const catalogItem = (
  itemName: string,
  unitAmount: number,
  libraryProductId: string | null = null
) => ({
  id: createRowId<"CatalogItem">(),
  name: name(itemName),
  description: null,
  currency: "CZK" as const,
  unitAmount: Integer(unitAmount),
  libraryProductId: libraryProductId === null ? null : name(libraryProductId),
})

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const run = testCreateRun({ evolu })
  const owner = deriveOfferOwner(evolu.appOwner)
  const detail = async (id: OfferId) => {
    const [row] = await evolu.loadQuery(offerDetailQuery(owner.id, id))
    return row
  }
  return {
    evolu,
    run,
    owner,
    detail,
    async [Symbol.asyncDispose]() {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("offer actions", () => {
  test("write every row under the given owner, never the app owner", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    const sectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Soups") })
    )
    const [lineId] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: sectionId,
        lines: [catalogItem("Broth", 4900)],
      })
    )
    if (lineId === undefined) throw new Error("No line added.")
    await run.ok(updateOffer({ owner, id: offerId, status: "published" }))
    await run.ok(
      updateOfferLine({ owner, id: lineId, availability: "soldOut" })
    )
    await run.ok(
      renameOfferSection({ owner, id: sectionId, name: name("Soup") })
    )
    await run.orThrow(duplicateOffer({ owner, id: offerId, name: name("2") }))

    const owners = await Promise.all(
      (["offer", "offerSection", "offerLine"] as const).map((table) =>
        evolu.loadQuery(
          createQuery((db) => db.selectFrom(table).select("ownerId"))
        )
      )
    )
    expect(owners.flat().map(({ ownerId }) => ownerId)).toEqual(
      Array(6).fill(owner.id)
    )
    expect(await evolu.loadQuery(offersQuery(evolu.appOwner.id))).toEqual([])
  }, 15_000)

  test("create a draft with no validity and update only the given fields", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const id = await run.ok(createOffer({ owner, name: name("Lunch") }))
    expect(await detail(id)).toEqual({
      id,
      name: "Lunch",
      status: "draft",
      validFrom: null,
      validTo: null,
      sections: [],
    })

    await run.ok(
      updateOffer({
        owner,
        id,
        status: "published",
        validFrom: TimestampMs(1000),
        validTo: TimestampMs(2000),
      })
    )
    await run.ok(updateOffer({ owner, id, validFrom: null }))

    expect(await detail(id)).toMatchObject({
      name: "Lunch",
      status: "published",
      validFrom: null,
      validTo: 2000,
    })
  }, 15_000)

  test("create an offer with its sections and their lines in the order given, discounts left out", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const id = await run.ok(
      createOffer({
        owner,
        name: name("From the catalog"),
        sections: [
          {
            name: name("Soups"),
            lines: [
              catalogItem("Broth", 4900, "broth"),
              catalogItem("Staff discount", -1000),
              catalogItem("Goulash soup", 5900),
            ],
          },
          { name: name("Drinks"), lines: [catalogItem("Tea", 3900)] },
        ],
      })
    )

    expect(
      (await detail(id))?.sections.map((section) => [
        section.name,
        section.sortOrder,
        section.lines.map((line) => [
          line.name,
          line.sortOrder,
          line.libraryProductId,
        ]),
      ])
    ).toEqual([
      [
        "Soups",
        0,
        [
          ["Broth", 0, "broth"],
          ["Goulash soup", 1, null],
        ],
      ],
      ["Drinks", 1, [["Tea", 0, null]]],
    ])
  }, 15_000)

  test("copy catalog items into lines appended after the section's last", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    const offerSectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Mains") })
    )
    const broth = catalogItem("Broth", 4900)
    await run.ok(addOfferLines({ owner, offerSectionId, lines: [broth] }))
    await run.ok(
      addOfferLines({
        owner,
        offerSectionId,
        lines: [
          catalogItem("Goulash", 15_900),
          catalogItem("Schnitzel", 18_900),
        ],
      })
    )

    const lines = (await detail(offerId))?.sections[0]?.lines
    expect(lines?.map(({ name, sortOrder }) => [name, sortOrder])).toEqual([
      ["Broth", 0],
      ["Goulash", 1],
      ["Schnitzel", 2],
    ])
    expect(lines?.[0]).toMatchObject({
      catalogItemId: broth.id,
      description: null,
      currency: "CZK",
      unitAmount: 4900,
      availability: null,
    })
  }, 15_000)

  test("add a typed line, from no catalog item, after the section's last", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    const offerSectionId = await run.ok(
      addOfferSection({
        owner,
        offerId,
        name: name("Soups"),
        lines: [catalogItem("Broth", 4900, "broth")],
      })
    )
    const [lineId] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId,
        lines: [
          {
            id: null,
            name: name("Lentil soup"),
            description: null,
            currency: "CZK",
            unitAmount: Integer(5500),
            libraryProductId: null,
          },
        ],
      })
    )

    const lines = (await detail(offerId))?.sections[0]?.lines
    expect(lines?.[1]).toEqual({
      id: lineId,
      catalogItemId: null,
      name: "Lentil soup",
      description: null,
      currency: "CZK",
      unitAmount: 5500,
      availability: null,
      sortOrder: 1,
      libraryProductId: null,
    })
  }, 15_000)

  test("add a section with its lines in the order given, after the offer's last, discounts left out", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    await run.ok(addOfferSection({ owner, offerId, name: name("Soups") }))
    const drinks = await run.ok(
      addOfferSection({
        owner,
        offerId,
        name: name("Drinks"),
        lines: [
          catalogItem("Lemonade", 5900),
          catalogItem("Loyalty discount", -2000),
          catalogItem("Espresso", 6500, "espresso"),
        ],
      })
    )
    const discountsOnly = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: drinks,
        lines: [catalogItem("Staff discount", -1000)],
      })
    )

    expect(discountsOnly).toEqual([])
    expect(
      (await detail(offerId))?.sections.map((section) => [
        section.id === drinks ? "drinks" : section.name,
        section.sortOrder,
        section.lines.map((line) => [
          line.name,
          line.sortOrder,
          line.libraryProductId,
        ]),
      ])
    ).toEqual([
      ["Soups", 0, []],
      [
        "drinks",
        1,
        [
          ["Lemonade", 0, null],
          ["Espresso", 1, "espresso"],
        ],
      ],
    ])
  }, 15_000)

  test("repeat tomorrow shifts each set bound by one calendar day across a DST change, an open bound stays open", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t
    // Prague (the test TZ) moves its clocks forward on 29 March 2026.
    const local = (day: number, hours: number, minutes: number) =>
      TimestampMs(new Date(2026, 2, day, hours, minutes).getTime())

    const saturday = await run.ok(createOffer({ owner, name: name("Sat") }))
    await run.ok(
      updateOffer({
        owner,
        id: saturday,
        status: "published",
        validFrom: local(28, 0, 0),
        validTo: local(28, 23, 59),
      })
    )
    const openStart = await run.ok(createOffer({ owner, name: name("Open") }))
    await run.ok(
      updateOffer({ owner, id: openStart, validTo: local(28, 23, 59) })
    )

    const sunday = await run.orThrow(
      duplicateOffer({ owner, id: saturday, name: name("Sun"), shiftDays: 1 })
    )
    const openCopy = await run.orThrow(
      duplicateOffer({ owner, id: openStart, name: name("Open"), shiftDays: 1 })
    )

    expect(await detail(sunday)).toMatchObject({
      status: "draft",
      validFrom: local(29, 0, 0),
      validTo: local(29, 23, 59),
    })
    expect(local(29, 23, 59) - local(28, 23, 59)).toBe(23 * 60 * 60 * 1000)
    expect(await detail(openCopy)).toMatchObject({
      validFrom: null,
      validTo: local(29, 23, 59),
    })
  }, 15_000)

  test("duplicate a draft copy of the live sections and lines in order", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const id = await run.ok(createOffer({ owner, name: name("Monday") }))
    await run.ok(
      updateOffer({
        owner,
        id,
        status: "published",
        validTo: TimestampMs(2000),
      })
    )
    const soups = await run.ok(
      addOfferSection({ owner, offerId: id, name: name("Soups") })
    )
    const gone = await run.ok(
      addOfferSection({ owner, offerId: id, name: name("Gone") })
    )
    const mains = await run.ok(
      addOfferSection({ owner, offerId: id, name: name("Mains") })
    )
    const [, deletedLine] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: soups,
        lines: [catalogItem("Broth", 4900), catalogItem("Old", 1)],
      })
    )
    if (deletedLine === undefined) throw new Error("No line added.")
    await run.ok(
      addOfferLines({
        owner,
        offerSectionId: mains,
        lines: [
          catalogItem("Goulash", 15_900),
          catalogItem("Schnitzel", 18_900),
        ],
      })
    )
    await run.ok(deleteOfferSection({ owner, id: gone }))
    await run.ok(deleteOfferLine({ owner, id: deletedLine }))
    await run.ok(
      updateOfferLine({
        owner,
        id: deletedLine,
        name: name("Still deleted"),
      })
    )

    const copyId = await run.orThrow(
      duplicateOffer({ owner, id, name: name("Monday (2)") })
    )

    const source = await detail(id)
    const copy = await detail(copyId)
    expect(copyId).not.toBe(id)
    expect(copy).toMatchObject({
      name: "Monday (2)",
      status: "draft",
      validFrom: null,
      validTo: 2000,
    })
    const outline = (offer: typeof copy) =>
      offer?.sections.map((section) => [
        section.name,
        section.sortOrder,
        section.lines.map((line) => [line.name, line.sortOrder]),
      ])
    expect(outline(copy)).toEqual([
      ["Soups", 0, [["Broth", 0]]],
      [
        "Mains",
        2,
        [
          ["Goulash", 0],
          ["Schnitzel", 1],
        ],
      ],
    ])
    expect(outline(copy)).toEqual(outline(source))
    const ids = (offer: typeof copy) =>
      offer?.sections.flatMap((section) => [
        section.id,
        ...section.lines.map((line) => line.id),
      ]) ?? []
    expect(ids(copy).filter((copied) => ids(source).includes(copied))).toEqual(
      []
    )
  }, 15_000)

  test("copy each item's library product into its line, and a duplicate keeps it", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Café") }))
    const offerSectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Coffee") })
    )
    await run.ok(
      addOfferLines({
        owner,
        offerSectionId,
        lines: [
          catalogItem("Espresso", 6500, "espresso"),
          catalogItem("House blend", 5500),
        ],
      })
    )
    const copyId = await run.orThrow(
      duplicateOffer({ owner, id: offerId, name: name("Café (2)") })
    )

    for (const id of [offerId, copyId])
      expect(
        (await detail(id))?.sections[0]?.lines.map((line) => [
          line.name,
          line.libraryProductId,
        ])
      ).toEqual([
        ["Espresso", "espresso"],
        ["House blend", null],
      ])
  }, 15_000)

  test("unlinking a line from its library product clears it, the rest kept", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Café") }))
    const offerSectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Coffee") })
    )
    const [lineId] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId,
        lines: [catalogItem("Espresso", 6500, "espresso")],
      })
    )
    if (lineId === undefined) throw new Error("No line added.")

    await run.ok(updateOfferLine({ owner, id: lineId, libraryProductId: null }))

    expect((await detail(offerId))?.sections[0]?.lines[0]).toMatchObject({
      name: "Espresso",
      unitAmount: 6500,
      libraryProductId: null,
    })
  }, 15_000)

  test("duplicate refuses an offer that is not there", async () => {
    await using t = await setUp()
    const { run, owner } = t
    const id = createRowId<"Offer">()

    expect(
      await run(duplicateOffer({ owner, id, name: name("Copy") }))
    ).toEqual({ ok: false, error: { type: "OfferNotFound", id } })
  }, 15_000)

  test("move a section or a line one place, and nothing at an edge", async () => {
    await using t = await setUp()
    const { run, owner, detail } = t

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    const [soups, mains, desserts] = [
      await run.ok(addOfferSection({ owner, offerId, name: name("Soups") })),
      await run.ok(addOfferSection({ owner, offerId, name: name("Mains") })),
      await run.ok(addOfferSection({ owner, offerId, name: name("Desserts") })),
    ]
    const [goulash, schnitzel] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: mains,
        lines: [
          catalogItem("Goulash", 15_900),
          catalogItem("Schnitzel", 18_900),
        ],
      })
    )
    if (goulash === undefined || schnitzel === undefined)
      throw new Error("No lines added.")
    const order = async () =>
      (await detail(offerId))?.sections.map((section) => [
        section.name,
        section.lines.map((line) => line.name),
      ])

    await run.ok(moveOfferSection({ owner, id: soups, direction: "up" }))
    await run.ok(moveOfferSection({ owner, id: desserts, direction: "down" }))
    await run.ok(moveOfferLine({ owner, id: goulash, direction: "up" }))
    await run.ok(moveOfferLine({ owner, id: schnitzel, direction: "down" }))
    expect(await order()).toEqual([
      ["Soups", []],
      ["Mains", ["Goulash", "Schnitzel"]],
      ["Desserts", []],
    ])

    await run.ok(moveOfferSection({ owner, id: desserts, direction: "up" }))
    await run.ok(moveOfferSection({ owner, id: soups, direction: "down" }))
    await run.ok(moveOfferLine({ owner, id: goulash, direction: "down" }))
    expect(await order()).toEqual([
      ["Desserts", []],
      ["Soups", []],
      ["Mains", ["Schnitzel", "Goulash"]],
    ])
  }, 15_000)

  test("soft-delete an offer, a section or a line, hiding its children", async () => {
    await using t = await setUp()
    const { evolu, run, owner, detail } = t

    const kept = await run.ok(createOffer({ owner, name: name("Kept") }))
    const removed = await run.ok(createOffer({ owner, name: name("Removed") }))
    const soups = await run.ok(
      addOfferSection({ owner, offerId: kept, name: name("Soups") })
    )
    const mains = await run.ok(
      addOfferSection({ owner, offerId: kept, name: name("Mains") })
    )
    const [broth, garlic] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: soups,
        lines: [catalogItem("Broth", 4900), catalogItem("Garlic", 5900)],
      })
    )
    if (broth === undefined || garlic === undefined)
      throw new Error("No lines added.")
    await run.ok(
      addOfferLines({
        owner,
        offerSectionId: mains,
        lines: [catalogItem("Goulash", 15_900)],
      })
    )

    await run.ok(deleteOffer({ owner, id: removed }))
    await run.ok(deleteOfferSection({ owner, id: mains }))
    await run.ok(deleteOfferLine({ owner, id: garlic }))

    expect(
      (await evolu.loadQuery(offersQuery(owner.id))).map(({ name }) => name)
    ).toEqual(["Kept"])
    expect(await detail(removed)).toBeUndefined()
    expect(
      (await detail(kept))?.sections.map((section) => [
        section.name,
        section.lines.map((line) => line.name),
      ])
    ).toEqual([["Soups", ["Broth"]]])
    // Soft: the rows stay, flagged, as the readonly half still reveals them.
    expect(
      await evolu.loadQuery(
        createQuery((db) =>
          db
            .selectFrom("offerSection")
            .select(["name", "isDeleted"])
            .where("id", "=", mains)
        )
      )
    ).toEqual([{ name: "Mains", isDeleted: 1 }])
  }, 15_000)
})

describe("offerOwnerVersionQuery", () => {
  test("is the owner's latest change over the three tables, a deletion included", async () => {
    await using t = await setUp()
    const { evolu, run, owner } = t
    const version = async (ownerId = owner.id) =>
      (await evolu.loadQuery(offerOwnerVersionQuery(ownerId)))[0]?.version
    const lastChange = async () => {
      const [line] = await evolu.loadQuery(
        createQuery((db) =>
          db.selectFrom("offerLine").select(["createdAt", "updatedAt"])
        )
      )
      return line?.updatedAt ?? line?.createdAt
    }

    expect(await version()).toBeNull()

    const offerId = await run.ok(createOffer({ owner, name: name("Lunch") }))
    const sectionId = await run.ok(
      addOfferSection({ owner, offerId, name: name("Soups") })
    )
    const [lineId] = await run.ok(
      addOfferLines({
        owner,
        offerSectionId: sectionId,
        lines: [catalogItem("Broth", 4900)],
      })
    )
    if (lineId === undefined) throw new Error("No line added.")
    expect(await version()).toBe(await lastChange())
    const added = await version()
    expect(added).toMatch(/^\d{4}-\d{2}-\d{2}T/u)

    // A later millisecond, so the deletion is the one latest change.
    await new Promise((resolve) => setTimeout(resolve, 5))
    await run.ok(deleteOfferLine({ owner, id: lineId }))
    expect(await version()).toBe(await lastChange())
    expect(String(await version()) > String(added)).toBe(true)

    // Another owner's rows move only its own version.
    const deleted = await version()
    const other = createSharedOwner(
      createOwnerSecret({ randomBytes: createRandomBytes() })
    )
    await new Promise((resolve) => setTimeout(resolve, 5))
    await run.ok(createOffer({ owner: other, name: name("Dinner") }))
    expect(await version()).toBe(deleted)
    expect(String(await version(other.id)) > String(deleted)).toBe(true)
    expect(await version(evolu.appOwner.id)).toBeNull()
  }, 15_000)
})
