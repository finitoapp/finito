import {
  createOwnerSecret,
  createRandomBytes,
  createSharedOwner,
  createSharedReadonlyOwner,
  testCreateRun,
} from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createEvoluTest } from "../../testing/evolu.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  linkBusinessSiteOffers,
  saveBusinessSite,
} from "./business-site-actions.ts"
import { deriveBusinessSiteOwner } from "./business-site-owner.ts"
import { businessSiteQuery } from "./business-site-queries.ts"
import { SiteSlugSchema } from "./business-site-types.ts"
import {
  decodeLinkedOfferOwner,
  encodeLinkedOfferOwner,
} from "./business-site-utils.ts"

const site = {
  slug: SiteSlugSchema.parse("bistro"),
  published: true,
  name: NonEmptyString255("Bistro Lípa"),
  description: null,
  address: null,
  phone: null,
  email: null,
  openingHours: null,
}

describe("saveBusinessSite", () => {
  test("writes the row under the site owner, never the app owner", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveBusinessSiteOwner(evolu.appOwner)

    await run.ok(saveBusinessSite({ owner, ...site }))
    await run.ok(saveBusinessSite({ owner, ...site, published: false }))

    expect(await evolu.loadQuery(businessSiteQuery(owner.id))).toMatchObject([
      { ownerId: owner.id, slug: "bistro", published: 0, name: "Bistro Lípa" },
    ])
    expect(await evolu.loadQuery(businessSiteQuery(evolu.appOwner.id))).toEqual(
      []
    )
  }, 15_000)
})

/** The readonly half of a fresh shared owner, standing in for the offer owner. */
const createOfferOwner = () =>
  createSharedReadonlyOwner(
    createSharedOwner(createOwnerSecret({ randomBytes: createRandomBytes() }))
  )

describe("linkBusinessSiteOffers", () => {
  test("links the offer owner under the site owner, and a later save keeps it", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveBusinessSiteOwner(evolu.appOwner)
    const offerOwner = createOfferOwner()
    const linked = {
      ownerId: owner.id,
      slug: "bistro",
      offerOwner: encodeLinkedOfferOwner(offerOwner),
    }

    await run.ok(saveBusinessSite({ owner, ...site }))
    await run.ok(linkBusinessSiteOffers({ siteOwner: owner, offerOwner }))
    expect(await evolu.loadQuery(businessSiteQuery(owner.id))).toMatchObject([
      linked,
    ])

    await run.ok(saveBusinessSite({ owner, ...site, published: false }))
    expect(await evolu.loadQuery(businessSiteQuery(owner.id))).toMatchObject([
      { ...linked, published: 0 },
    ])
    expect(await evolu.loadQuery(businessSiteQuery(evolu.appOwner.id))).toEqual(
      []
    )
  }, 15_000)

  test("creates no row, which would have no slug, before the site is saved", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun({ evolu })
    const owner = deriveBusinessSiteOwner(evolu.appOwner)

    await run.ok(
      linkBusinessSiteOffers({
        siteOwner: owner,
        offerOwner: createOfferOwner(),
      })
    )

    expect(await evolu.loadQuery(businessSiteQuery(owner.id))).toEqual([])
  }, 15_000)
})

describe("decodeLinkedOfferOwner", () => {
  test("reads back the owner the column was written with", () => {
    const owner = createOfferOwner()

    expect(decodeLinkedOfferOwner(encodeLinkedOfferOwner(owner))).toEqual(owner)
  })

  test("is null for no link or a value that is no owner", () => {
    for (const value of [null, "", "not json", "{}", '{"ownerId":"x"}'])
      expect(decodeLinkedOfferOwner(value), String(value)).toBeNull()
  })
})
