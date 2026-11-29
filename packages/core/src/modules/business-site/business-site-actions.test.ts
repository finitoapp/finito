import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createEvoluTest } from "../../testing/evolu.ts"
import { createMasterKey } from "../shared/key-derivation.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import { saveBusinessSite } from "./business-site-actions.ts"
import { deriveBusinessSiteOwner } from "./business-site-owner.ts"
import { businessSiteQuery } from "./business-site-queries.ts"
import { SiteSlugSchema } from "./business-site-types.ts"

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
    const owner = deriveBusinessSiteOwner(createMasterKey())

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
