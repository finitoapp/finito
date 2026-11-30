import { err, ok } from "@evolu/common"
import { encodeLinkedOfferOwner } from "@payky/core/modules/business-site/business-site-utils"
import type {
  OfferLineRow,
  OfferRow,
  OfferSectionRow,
} from "@payky/core/modules/offer/offer"
import { createRowId } from "@payky/core/modules/shared/evolu-utils"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import type { OfferRows } from "@payky/core/runtime/business-site-reader"
import {
  createTestLibraryProduct,
  testProductLibrary,
} from "@payky/core/testing/product-library"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import type { SiteDeps } from "../../../../server/site-deps"
import { loadSiteDeps } from "../../../../server/site-deps"
import { createJsonSiteRegistry } from "../../../../server/site-registry"
import {
  createTestSiteOwner,
  testNoProductLibrary,
  testSiteRow,
} from "../../../../server/site-test-fixtures"
import MenuPage, { generateMetadata } from "./page"

vi.mock("../../../../server/site-deps", () => ({ loadSiteDeps: vi.fn() }))

const name = NonEmptyString255
/** Wednesday 2 December 2026, 11:30 in Prague. */
const now = Date.UTC(2026, 11, 2, 10, 30)
const at = (day: number, hour: number, month = 11) =>
  TimestampMs(Date.UTC(2026, month, day, hour))

const offerRow = (values: Partial<OfferRow> & Pick<OfferRow, "name">) => ({
  id: createRowId<"Offer">(),
  status: "published" as const,
  validFrom: null,
  validTo: null,
  ...values,
})

const lunch = offerRow({
  name: name("Polední <b>menu</b>"),
  validFrom: at(2, 10),
  validTo: at(2, 13),
})

const sectionRow = (sectionName: string, sortOrder: number) =>
  ({
    id: createRowId<"OfferSection">(),
    offerId: lunch.id,
    name: name(sectionName),
    sortOrder: NonNegativeInteger(sortOrder),
  }) satisfies OfferSectionRow
const soups = sectionRow("Polévky", 0)
const mains = sectionRow("Hlavní jídla", 1)
const desserts = sectionRow("Dezerty", 2)
const drinks = sectionRow("Nápoje", 3)

const lineRow = (
  section: OfferSectionRow,
  values: Partial<OfferLineRow> & Pick<OfferLineRow, "name" | "unitAmount">
) =>
  ({
    id: createRowId<"OfferLine">(),
    offerSectionId: section.id,
    catalogItemId: null,
    description: null,
    currency: "CZK",
    availability: null,
    sortOrder: NonNegativeInteger(0),
    libraryProductId: null,
    ...values,
  }) satisfies OfferLineRow

const testOfferRows: OfferRows = {
  offers: [
    lunch,
    offerRow({
      name: name("Týdenní nabídka"),
      validFrom: at(30, 7, 10),
      validTo: at(4, 21),
    }),
    offerRow({ name: name("Od rána"), validFrom: at(2, 6) }),
    offerRow({ name: name("Do Vánoc"), validTo: at(24, 11) }),
    offerRow({ name: name("Stálá nabídka") }),
    offerRow({ name: name("Snídaně"), validFrom: at(2, 6), validTo: at(2, 9) }),
    offerRow({ name: name("Večeře"), validFrom: at(2, 16) }),
    offerRow({ name: name("Návrh"), status: "draft" }),
  ],
  sections: [soups, mains, desserts, drinks],
  lines: [
    lineRow(soups, {
      name: name("Vývar"),
      description: name("S nudlemi"),
      unitAmount: Integer(5900),
      availability: "soldOut",
    }),
    lineRow(soups, {
      name: name("Gulášovka"),
      unitAmount: Integer(6950),
      sortOrder: NonNegativeInteger(1),
    }),
    lineRow(soups, {
      name: name("Chléb"),
      unitAmount: Integer(1500),
      availability: "hidden",
      sortOrder: NonNegativeInteger(2),
    }),
    lineRow(mains, {
      name: name("Řízek <i>s kaší</i>"),
      currency: "EUR",
      unitAmount: Integer(1490),
    }),
    lineRow(desserts, {
      name: name("Štrúdl"),
      unitAmount: Integer(6500),
      availability: "hidden",
    }),
  ],
}

const linkedSite = (values: Parameters<typeof testSiteRow>[0] = {}) =>
  testSiteRow({
    offerOwner: encodeLinkedOfferOwner(createTestSiteOwner()),
    ...values,
  })

/** Soups known to the library: broth with a picture, goulash soup without. */
const testLibrary = {
  ...testProductLibrary,
  products: [
    createTestLibraryProduct({ id: "broth", image: "broth.3f9a" }),
    createTestLibraryProduct({ id: "goulash-soup" }),
  ],
}

const serve = ({
  readSite = async () => ok(linkedSite()),
  readOffers = async () => ok(testOfferRows),
  loadProductLibrary = async () => ok(testLibrary),
}: Partial<
  Pick<SiteDeps, "readSite" | "readOffers" | "loadProductLibrary">
> = {}) => {
  const deps: SiteDeps = {
    registry: createJsonSiteRegistry({ bistro: createTestSiteOwner() }),
    readSite,
    readOffers: vi.fn(readOffers),
    loadProductLibrary,
    productLibraryBaseUrl: "https://products.test",
    revalidatePath: () => undefined,
    corsOrigins: new Set(),
  }
  vi.mocked(loadSiteDeps).mockReturnValue(deps)
  return deps
}

const props = (slug: string) => ({ params: Promise.resolve({ slug }) })
const render = async (slug = "bistro") =>
  renderToStaticMarkup(await MenuPage(props(slug)))

const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }
const siteLink = 'href="/bistro"'

describe("business site menu page", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now })
    serve()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test("shows the published offers valid now, the soonest to end first, with their validity in Prague", async () => {
    const html = await render()
    const shown = [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/gu)].map(
      ([, offer]) => offer
    )

    expect(shown).toEqual([
      "Polední &lt;b&gt;menu&lt;/b&gt;",
      "Týdenní nabídka",
      "Do Vánoc",
      "Od rána",
      "Stálá nabídka",
    ])
    expect(html).toContain(">2. 12. 11:00–14:00</p>")
    expect(html).toMatch(/>30\. 11\. 0?8:00\s–\s4\. 12\. 22:00<\/p>/u)
    expect(html).toContain(">od 2. 12. 07:00</p>")
    expect(html).toContain(">do 24. 12. 12:00</p>")
    expect(html).toContain(siteLink)
    expect(html).toContain('href="https://finito.fit">Vytvořeno ve Finitu</a>')
  })

  test("shows sections and lines in order: a sold-out line struck through, hidden lines and empty sections left out", async () => {
    const html = await render()

    expect(
      [...html.matchAll(/<h3[^>]*>([^<]*)</gu)].map(([, section]) => section)
    ).toEqual(["Polévky", "Hlavní jídla"])
    expect(html).toMatch(
      /<span class="[^"]*text-muted-foreground">Vývar<\/span><span[^>]*>S nudlemi<\/span><span[^>]*><span class="[^"]*line-through">59\sKč<\/span><span[^>]*>vyprodáno<\/span><\/span>/u
    )
    expect(html.match(/vyprodáno/gu)).toHaveLength(1)
    expect(html).toContain(">Gulášovka</span>")
    expect(html).toContain(">69,50 Kč</span>")
    expect(html).toContain(">Řízek &lt;i&gt;s kaší&lt;/i&gt;</span>")
    expect(html).toContain(">14,90 €</span>")
    for (const left of ["Chléb", "Dezerty", "Štrúdl", "Nápoje"])
      expect(html).not.toContain(left)
    expect(html.indexOf("Vývar")).toBeLessThan(html.indexOf("Gulášovka"))
  })

  test("shows a line's library picture beside it, greyed when sold out, and none without one", async () => {
    const [broth, goulashSoup, ...rest] = testOfferRows.lines
    if (broth === undefined || goulashSoup === undefined)
      throw new Error("No soups.")
    serve({
      readOffers: async () =>
        ok({
          ...testOfferRows,
          lines: [
            { ...broth, libraryProductId: name("broth") },
            // Known to the library, but with no picture.
            { ...goulashSoup, libraryProductId: name("goulash-soup") },
            ...rest,
          ],
        }),
    })
    const html = await render()

    expect(html.match(/<img /gu)).toHaveLength(1)
    expect(html).toMatch(
      /<span[^>]*>Vývar<\/span>.*?<\/div><img class="[^"]*opacity-50 grayscale" src="https:\/\/products\.test\/v1\/img\/broth\.3f9a-256\.webp" srcSet="https:\/\/products\.test\/v1\/img\/broth\.3f9a-256\.webp 256w, https:\/\/products\.test\/v1\/img\/broth\.3f9a-512\.webp 512w" sizes="[^"]+" alt="" width="160" height="160" loading="lazy" decoding="async"\/><\/li>/u
    )
    expect(html).toMatch(/<span[^>]*>Gulášovka<\/span>.*?<\/div><\/li>/u)
  })

  test("shows the lines without pictures when the library cannot be loaded", async () => {
    serve({
      readOffers: async () =>
        ok({
          ...testOfferRows,
          lines: testOfferRows.lines.map((line) => ({
            ...line,
            libraryProductId: name("broth"),
          })),
        }),
      ...testNoProductLibrary,
    })
    const html = await render()

    expect(html).not.toContain("<img")
    expect(html).toContain(">Vývar</span>")
    expect(html).toContain(">Gulášovka</span>")
  })

  test("answers 200 with a note and a link back to the site when no offer is live", async () => {
    serve({
      readOffers: async () =>
        // Only the expired, the future and the draft one.
        ok({ ...testOfferRows, offers: testOfferRows.offers.slice(5) }),
    })
    const html = await render()

    expect(html).toContain("Nabídka teď není k dispozici.")
    expect(html).not.toContain("<h2")
    expect(html).toContain(siteLink)

    serve({
      readOffers: async () => ok({ offers: [], sections: [], lines: [] }),
    })
    expect(await render()).toContain("Nabídka teď není k dispozici.")
  })

  test("answers 404, reading no offers, when the site links no offer owner or is not served", async () => {
    for (const offerOwner of [null, name("not an owner")]) {
      const deps = serve({
        readSite: async () => ok(testSiteRow({ offerOwner })),
      })
      await expect(render(), String(offerOwner)).rejects.toMatchObject(notFound)
      expect(deps.readOffers).not.toHaveBeenCalled()
    }

    serve({ readSite: async () => ok(linkedSite({ published: 0 })) })
    await expect(render()).rejects.toMatchObject(notFound)
    serve()
    await expect(render("kavarna")).rejects.toMatchObject(notFound)
  })

  test("throws when the offers cannot be read, so ISR keeps serving the last good page", async () => {
    serve({
      readOffers: async () =>
        err({ type: "BusinessSiteRelayError", cause: null }),
    })

    await expect(render()).rejects.toThrow("could not be read")
    await expect(generateMetadata(props("bistro"))).rejects.toThrow(
      "could not be read"
    )
  })

  test("titles the page by the site and points the canonical link at the public menu address", async () => {
    expect(await generateMetadata(props("bistro"))).toEqual({
      title: "Nabídka – Bistro Lípa",
      alternates: { canonical: "https://sites.finito.fit/bistro/menu" },
    })

    serve({ readSite: async () => ok(linkedSite({ name: null })) })
    expect(await generateMetadata(props("bistro"))).toMatchObject({
      title: "Nabídka – bistro",
    })
  })
})
