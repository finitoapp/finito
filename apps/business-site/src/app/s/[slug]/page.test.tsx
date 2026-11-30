import { err, ok } from "@evolu/common"
import { encodeLinkedOfferOwner } from "@payky/core/modules/business-site/business-site-utils"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import type { SiteDeps } from "../../../server/site-deps"
import { loadSiteDeps } from "../../../server/site-deps"
import {
  createJsonSiteRegistry,
  createStoreSiteRegistry,
  type SiteRegistry,
} from "../../../server/site-registry"
import {
  createMemoryStore,
  createTestSiteOwner,
  testNoProductLibrary,
  testSiteRow,
  testSlug,
  testUpdatedAt,
} from "../../../server/site-test-fixtures"
import SitePage, { generateMetadata } from "./page"

vi.mock("../../../server/site-deps", () => ({ loadSiteDeps: vi.fn() }))

const owner = createTestSiteOwner()

const serve = (
  readSite: SiteDeps["readSite"],
  registry: SiteRegistry = createJsonSiteRegistry({ bistro: owner })
) =>
  vi.mocked(loadSiteDeps).mockReturnValue({
    registry,
    readSite,
    readOffers: async () => ok({ offers: [], sections: [], lines: [] }),
    ...testNoProductLibrary,
    revalidatePath: () => undefined,
    corsOrigins: new Set(),
  })

const props = (slug: string) => ({ params: Promise.resolve({ slug }) })
const render = async (slug = "bistro") =>
  renderToStaticMarkup(await SitePage(props(slug)))

const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }

describe("business site page", () => {
  beforeEach(() => {
    serve(async () => ok(testSiteRow()))
  })

  test("throws when the read fails, so ISR keeps serving the last good page", async () => {
    serve(async () => err({ type: "BusinessSiteRelayError", cause: null }))

    await expect(render()).rejects.toThrow("could not be read")
    await expect(generateMetadata(props("bistro"))).rejects.toThrow(
      "could not be read"
    )
  })

  test("answers 404 for a slug the registry lacks, no row or an unpublished row", async () => {
    await expect(render("kavarna")).rejects.toMatchObject(notFound)
    await expect(render("Bistro")).rejects.toMatchObject(notFound)
    for (const row of [null, testSiteRow({ published: 0 })]) {
      serve(async () => ok(row))
      await expect(render()).rejects.toMatchObject(notFound)
    }
  })

  test("serves the registered address while the row names a slug not registered yet", async () => {
    serve(async () => ok(testSiteRow({ slug: testSlug("bistro-lipa") })))
    const html = await render()

    expect(html).toContain('"url":"https://sites.finito.fit/bistro"')
    expect(await generateMetadata(props("bistro"))).toMatchObject({
      alternates: { canonical: "https://sites.finito.fit/bistro" },
    })
  })

  test("answers 404 at an address the owner moved from, or for an owner taken down", async () => {
    const { store, entries } = createMemoryStore()
    const registry = createStoreSiteRegistry(store)
    const claim = (slug: string, minutes: number) =>
      registry.claim?.({
        owner,
        slug: testSlug(slug),
        updatedAt: testUpdatedAt(minutes),
      })
    await claim("bistro", 0)
    // Held by hand after the owner moved on: the pointer names the new slug.
    const held = entries.get("site:bistro") ?? ""
    await claim("bistro-lipa", 1)
    entries.set("site:bistro", held)
    serve(
      async () => ok(testSiteRow({ slug: testSlug("bistro-lipa") })),
      registry
    )

    await expect(render("bistro")).rejects.toMatchObject(notFound)
    expect(await render("bistro-lipa")).toContain("Bistro Lípa")

    entries.set(`blocked:${owner.id}`, "1")
    await expect(render("bistro-lipa")).rejects.toMatchObject(notFound)
  })

  test("answers 404 for a reserved address", async () => {
    serve(
      async () => ok(testSiteRow({ slug: testSlug("admin") })),
      createJsonSiteRegistry({ admin: owner })
    )
    await expect(render("admin")).rejects.toMatchObject(notFound)
  })

  test("renders the row as escaped text with links, metadata and JSON-LD", async () => {
    serve(async () =>
      ok(
        testSiteRow({
          name: NonEmptyString255("Bistro <b>Lípa</b>"),
          description: NonEmptyString255("</script><script>alert(1)</script>"),
        })
      )
    )
    const html = await render()

    expect(html).toContain("Bistro &lt;b&gt;Lípa&lt;/b&gt;")
    expect(html).not.toContain("<script>alert(1)")
    expect(html).toContain("\\u003c/script>\\u003cscript>alert(1)")
    expect(html).toContain('"@type":"LocalBusiness"')
    expect(html).toContain('"url":"https://sites.finito.fit/bistro"')
    expect(html).toContain(
      'href="https://www.google.com/maps/search/?api=1&amp;query=Lipov%C3%A1%201%2C%20Praha"'
    )
    expect(html).toContain('href="tel:+420777123456"')
    expect(html).toContain('href="mailto:ahoj@bistro.cz"')
    expect(html).toContain("Po–Pá 8–18\nSo 9–12")
    expect(html).toContain('href="https://finito.fit"')
    expect(await generateMetadata(props("bistro"))).toEqual({
      title: "Bistro <b>Lípa</b>",
      description: "</script><script>alert(1)</script>",
      alternates: { canonical: "https://sites.finito.fit/bistro" },
    })
  })

  test("links the offers only when the row links an offer owner", async () => {
    const menuLink = 'href="https://sites.finito.fit/bistro/menu">Nabídka</a>'
    serve(async () =>
      ok(
        testSiteRow({
          offerOwner: encodeLinkedOfferOwner(createTestSiteOwner()),
        })
      )
    )
    expect(await render()).toContain(menuLink)

    for (const offerOwner of [null, NonEmptyString255("not an owner")]) {
      serve(async () => ok(testSiteRow({ offerOwner })))
      expect(await render(), String(offerOwner)).not.toContain(menuLink)
    }
  })

  test("leaves out the details a row does not have", async () => {
    serve(async () =>
      ok(
        testSiteRow({
          name: null,
          description: null,
          address: null,
          phone: null,
          email: null,
          openingHours: null,
        })
      )
    )
    const html = await render()

    expect(html).toContain(">bistro</h1>")
    expect(html).not.toContain("<dd")
    expect(await generateMetadata(props("bistro"))).toEqual({
      title: "bistro",
      description: undefined,
      alternates: { canonical: "https://sites.finito.fit/bistro" },
    })
  })
})
