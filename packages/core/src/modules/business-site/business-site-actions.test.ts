import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { z } from "zod"
import { createQuery } from "../../evolu/schema.ts"
import { SiteTemplateManifestJson } from "../../integrations/business-site/site-template-contract.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import {
  addOfferLines,
  addOfferSection,
  createOffer,
  deleteOffer,
} from "../offer/offer-actions.ts"
import { deriveOfferOwner } from "../offer/offer-owner.ts"
import { offerOwnerVersionQuery } from "../offer/offer-queries.ts"
import { saveOpeningHours } from "../opening-hours/opening-hours-actions.ts"
import { deriveOpeningHoursOwner } from "../opening-hours/opening-hours-owner.ts"
import { closedWeek } from "../opening-hours/opening-hours-types.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import { Integer, NonEmptyString255 } from "../shared/schema.ts"
import {
  connectBusinessSite,
  disconnectBusinessSite,
  loadSiteContent,
  saveBusinessSiteForm,
  setBusinessSiteManifest,
} from "./business-site-actions.ts"
import {
  businessSiteConnectionQuery,
  businessSiteConnectionsQuery,
} from "./business-site-queries.ts"
import {
  createFakeSites,
  pairingLink,
  siteManifest,
  sitesUrl,
  siteUrl,
} from "./business-site-test-fixtures.ts"
import {
  BusinessSiteValuesJson,
  businessSiteConnectionId,
} from "./business-site-types.ts"

const setUpConnections = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const fake = createFakeSites()
  const run = testCreateRun({ ...evoluTestDeps(evolu), ...fake.deps })
  const connections = () =>
    evolu.loadQuery(businessSiteConnectionsQuery(evolu.appOwner.id))
  return {
    evolu,
    run,
    sites: fake.sites,
    connections,
    async [Symbol.asyncDispose]() {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

describe("connectBusinessSite", () => {
  test("pairs and stores an unpublished connection with no values, under the app owner", async () => {
    await using t = await setUpConnections()

    const id = await t.run.orThrow(
      connectBusinessSite({ link: pairingLink(), sitesUrl })
    )

    expect(id).toBe(businessSiteConnectionId(siteUrl()))
    expect(await t.connections()).toMatchObject([
      {
        id,
        ownerId: t.evolu.appOwner.id,
        url: siteUrl(),
        token: "site-token-1",
        manifestJson: z.encode(SiteTemplateManifestJson, siteManifest()),
        valuesJson: "{}",
        published: null,
      },
    ])
    // Nothing under any other owner.
    expect(
      await t.evolu.loadQuery(
        createQuery((db) =>
          db.selectFrom("businessSiteConnection").select("ownerId")
        )
      )
    ).toEqual([{ ownerId: t.evolu.appOwner.id }])
  }, 15_000)

  test("refuses a link that is not a pairing link of the sites host", async () => {
    await using t = await setUpConnections()

    expect(
      await t.run(
        connectBusinessSite({
          link: "https://evil.example/bistro#pair=pairing-code",
          sitesUrl,
        })
      )
    ).toEqual({
      ok: false,
      error: { type: "BusinessSiteLinkInvalid", rejection: "foreignSite" },
    })
    expect(
      await t.run(connectBusinessSite({ link: siteUrl(), sitesUrl }))
    ).toEqual({
      ok: false,
      error: { type: "BusinessSiteLinkInvalid", rejection: "missingCode" },
    })
    expect(t.sites.pushes).toEqual([])
    expect(await t.connections()).toEqual([])
  }, 15_000)

  test("stores nothing when the site refuses the code", async () => {
    await using t = await setUpConnections()
    t.sites.pairing = "invalid"

    expect(
      await t.run(connectBusinessSite({ link: pairingLink(), sitesUrl }))
    ).toEqual({
      ok: false,
      error: { type: "BusinessSitePairingRefused", url: siteUrl() },
    })
    expect(await t.connections()).toEqual([])
  }, 15_000)

  test("passes on a failing site", async () => {
    await using t = await setUpConnections()
    await using failing = testCreateRun({
      ...evoluTestDeps(t.evolu),
      fetch: async () => new Response("down", { status: 503 }),
    })

    expect(
      await failing(connectBusinessSite({ link: pairingLink(), sitesUrl }))
    ).toMatchObject({
      ok: false,
      error: { type: "BusinessSiteHttpError", status: 503 },
    })
    expect(await t.connections()).toEqual([])
  }, 15_000)

  test("pairing a connected site again replaces its token and manifest and keeps its values and Published", async () => {
    await using t = await setUpConnections()
    const id = await t.run.orThrow(
      connectBusinessSite({ link: pairingLink(), sitesUrl })
    )
    const values = { name: "Bistro", showMap: false }
    await t.run.ok(saveBusinessSiteForm({ id, values, published: false }))

    t.sites.token = "site-token-2"
    t.sites.manifest = siteManifest("2")
    expect(
      await t.run.orThrow(
        connectBusinessSite({
          link: pairingLink("bistro", "new-code"),
          sitesUrl,
        })
      )
    ).toBe(id)

    expect(await t.connections()).toMatchObject([
      {
        id,
        token: "site-token-2",
        manifestJson: z.encode(SiteTemplateManifestJson, siteManifest("2")),
        valuesJson: z.encode(BusinessSiteValuesJson, values),
        published: 0,
      },
    ])
  }, 15_000)

  test("pairing a disconnected site again starts it over", async () => {
    await using t = await setUpConnections()
    const id = await t.run.orThrow(
      connectBusinessSite({ link: pairingLink(), sitesUrl })
    )
    await t.run.ok(
      saveBusinessSiteForm({ id, values: { name: "Bistro" }, published: false })
    )
    await t.run.ok(disconnectBusinessSite({ id }))

    await t.run.orThrow(connectBusinessSite({ link: pairingLink(), sitesUrl }))

    expect(await t.connections()).toMatchObject([
      { id, valuesJson: "{}", published: null },
    ])
  }, 15_000)
})

describe("site connection actions", () => {
  test("save the form, store a manifest and disconnect, under the app owner", async () => {
    await using t = await setUpConnections()
    const id = await t.run.orThrow(
      connectBusinessSite({ link: pairingLink(), sitesUrl })
    )
    const other = await t.run.orThrow(
      connectBusinessSite({ link: pairingLink("kavarna"), sitesUrl })
    )

    await t.run.ok(
      saveBusinessSiteForm({
        id,
        values: { name: "Bistro", menu: null },
        published: false,
      })
    )
    await t.run.ok(setBusinessSiteManifest({ id, manifest: siteManifest("3") }))
    expect(
      await t.evolu.loadQuery(
        businessSiteConnectionQuery(t.evolu.appOwner.id, id)
      )
    ).toMatchObject([
      {
        valuesJson: '{"name":"Bistro","menu":null}',
        published: 0,
        manifestJson: z.encode(SiteTemplateManifestJson, siteManifest("3")),
      },
    ])

    await t.run.ok(disconnectBusinessSite({ id }))
    expect((await t.connections()).map((row) => row.id)).toEqual([other])
    expect(
      await t.evolu.loadQuery(
        createQuery((db) =>
          db
            .selectFrom("businessSiteConnection")
            .select(["ownerId", "isDeleted"])
            .where("id", "=", id)
        )
      )
    ).toEqual([{ ownerId: t.evolu.appOwner.id, isDeleted: 1 }])
  }, 15_000)
})

describe("loadSiteContent", () => {
  test("composes the chosen offer and the account's hours, versioned by their latest change", async () => {
    await using t = await setUpConnections()
    const { evolu, run } = t
    const offerOwner = deriveOfferOwner(evolu.appOwner)
    const hoursOwner = deriveOpeningHoursOwner(evolu.appOwner)
    const id = await run.orThrow(
      connectBusinessSite({ link: pairingLink(), sitesUrl })
    )
    const [connection] = await t.connections()
    if (connection === undefined) throw new Error("Not connected.")
    const load = async () => {
      const [row] = await t.connections()
      if (row === undefined) throw new Error("Not connected.")
      return run.orThrow(loadSiteContent(row))
    }

    expect(await load()).toEqual({
      contract: 1,
      version: connection.updatedAt ?? connection.createdAt,
      versions: {
        connection: connection.updatedAt ?? connection.createdAt,
        offers: null,
        openingHours: null,
      },
      published: false,
      values: {
        name: null,
        showMap: null,
        colorScheme: null,
        menu: null,
        hours: null,
      },
    })

    const offerId = await run.ok(
      createOffer({ owner: offerOwner, name: NonEmptyString255("Lunch") })
    )
    const sectionId = await run.ok(
      addOfferSection({
        owner: offerOwner,
        offerId,
        name: NonEmptyString255("Soups"),
      })
    )
    await run.ok(
      addOfferLines({
        owner: offerOwner,
        offerSectionId: sectionId,
        catalogItems: [
          {
            id: createRowId<"CatalogItem">(),
            name: NonEmptyString255("Broth"),
            description: null,
            currency: "CZK",
            unitAmount: Integer(4900),
            libraryProductId: null,
          },
        ],
      })
    )
    await run.ok(
      saveOpeningHours({
        owner: hoursOwner,
        week: closedWeek,
        publicHolidaysCountry: "CZ",
      })
    )
    await run.ok(
      saveBusinessSiteForm({
        id,
        values: { name: "Bistro", menu: offerId },
        published: true,
      })
    )

    const content = await load()
    expect(content.values).toEqual({
      name: "Bistro",
      showMap: null,
      colorScheme: null,
      menu: {
        name: "Lunch",
        status: "draft",
        validFrom: null,
        validTo: null,
        sections: [
          {
            name: "Soups",
            lines: [
              {
                name: "Broth",
                description: null,
                currency: "CZK",
                unitAmount: 4900,
                availability: null,
                libraryProductId: null,
              },
            ],
          },
        ],
      },
      hours: {
        week: closedWeek,
        publicHolidaysCountry: "CZ",
        seasons: [],
        exceptions: [],
      },
    })
    // The same synced state composes the same content.
    expect(JSON.stringify(await load())).toBe(JSON.stringify(content))

    // A deleted offer goes as none, and its deletion moves the version.
    await new Promise((resolve) => setTimeout(resolve, 5))
    await run.ok(deleteOffer({ owner: offerOwner, id: offerId }))
    const [offerVersion] = await evolu.loadQuery(
      offerOwnerVersionQuery(offerOwner.id)
    )
    const deleted = await load()
    expect(deleted.values.menu).toBeNull()
    expect(deleted.version).toBe(offerVersion?.version)
    expect(deleted.versions.offers).toBe(offerVersion?.version)
    expect(deleted.version > content.version).toBe(true)
  }, 15_000)

  test("refuses a stored manifest it cannot read", async () => {
    await using t = await setUpConnections()
    await t.run.orThrow(connectBusinessSite({ link: pairingLink(), sitesUrl }))
    const [row] = await t.connections()
    if (row === undefined) throw new Error("Not connected.")

    expect(
      await t.run(loadSiteContent({ ...row, manifestJson: '{"contract":2}' }))
    ).toEqual({
      ok: false,
      error: { type: "BusinessSiteManifestUnreadable", id: row.id },
    })
  }, 15_000)
})
