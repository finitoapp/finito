import { ok } from "@evolu/common"
import {
  createTestLibraryProduct,
  testProductLibrary,
} from "@payky/core/testing/product-library"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { loadSiteDeps } from "../../server/site-deps"
import {
  createTestDeps,
  testBasicValues,
  testNoProductLibrary,
  testNow,
  testOffer,
  testSlug,
} from "../../server/site-test-fixtures"
import type { SiteValues } from "../site-template"
import { BasicHome } from "./basic-home"
import { BasicMenu } from "./basic-menu"

vi.mock("../../server/site-deps", () => ({ loadSiteDeps: vi.fn() }))

const slug = testSlug("bistro")

const renderHome = (values: SiteValues = testBasicValues) =>
  renderToStaticMarkup(BasicHome({ slug, values }))

const renderMenu = async (values: SiteValues = testBasicValues) =>
  renderToStaticMarkup(await BasicMenu({ slug, values }))

const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }

/** Soups known to the library: broth with a picture, goulash soup without. */
const testLibrary = {
  ...testProductLibrary,
  products: [
    createTestLibraryProduct({ id: "broth", image: "broth.3f9a" }),
    createTestLibraryProduct({ id: "goulash-soup" }),
  ],
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: testNow })
  vi.mocked(loadSiteDeps).mockReturnValue(
    createTestDeps({
      loadProductLibrary: async () => ok(testLibrary),
      productLibraryBaseUrl: "https://products.test",
    }).deps
  )
})
afterEach(() => {
  vi.useRealTimers()
})

describe("basic home page", () => {
  test("renders the values as escaped text with links and JSON-LD", () => {
    const html = renderHome({
      ...testBasicValues,
      name: "Bistro <b>Lípa</b>",
      about: "</script><script>alert(1)</script>",
    })

    expect(html).toContain(">Bistro &lt;b&gt;Lípa&lt;/b&gt;</h1>")
    expect(html).toContain(">Polévky a chleba</p>")
    expect(html).not.toContain("<script>alert(1)")
    expect(html).toContain("\\u003c/script>\\u003cscript>alert(1)")
    expect(html).toContain('"@type":"LocalBusiness"')
    expect(html).toContain('"url":"https://sites.finito.fit/bistro"')
    expect(html).toContain(
      '"sameAs":["https://instagram.com/bistro","https://facebook.com/bistro"]'
    )
    expect(html).toContain(
      'href="https://www.google.com/maps/search/?api=1&amp;query=Lipov%C3%A1%201%2C%20Praha"'
    )
    expect(html).toContain('href="tel:+420777123456"')
    expect(html).toContain('href="mailto:ahoj@bistro.cz"')
    expect(html).toContain('href="https://instagram.com/bistro"')
    expect(html).toContain('href="https://facebook.com/bistro"')
    expect(html).toContain('href="/bistro/menu">Nabídka</a>')
    expect(html).toContain('href="https://finito.fit">Vytvořeno ve Finitu</a>')
  })

  test("shows the address without a map link while showMap is off", () => {
    const html = renderHome({ ...testBasicValues, showMap: false })

    expect(html).not.toContain("google.com/maps")
    expect(html).toContain(">Lipová 1, Praha</dd>")
  })

  test("leaves out what the values do not have, and names the site by its slug", () => {
    const html = renderHome({})

    expect(html).toContain(">bistro</h1>")
    expect(html).not.toContain("<dd")
    expect(html).not.toContain("<p")
    expect(html).not.toContain('href="/bistro/menu"')
    expect(html).not.toContain("Instagram")
    expect(html).toContain('"sameAs":[]')
  })

  test("links the menu page only while the menu field holds an offer, live or not", () => {
    expect(
      renderHome({
        menu: testOffer({ validFrom: null, validTo: null, status: "draft" }),
      })
    ).toContain('href="/bistro/menu"')
    expect(renderHome({ menu: null })).not.toContain('href="/bistro/menu"')
  })

  test("shows the next seven days of hours in Prague, today first and highlighted, with holiday and exception notes", () => {
    // Tuesday 22 December 2026, 00:30 in Prague, still the 21st in UTC.
    vi.setSystemTime(Date.UTC(2026, 11, 21, 23, 30))
    const html = renderHome({ hours: testBasicValues.hours ?? null })
    const days = [...html.matchAll(/<li([^>]*)>(.*?)<\/li>/gu)].map(
      ([, attributes, day]) => ({
        today: attributes?.includes('aria-current="date"') === true,
        text: day
          ?.replaceAll(/<[^>]+>/gu, " ")
          .replaceAll(/\s+/gu, " ")
          .trim(),
      })
    )

    expect(days).toEqual([
      { today: true, text: "úterý 22. 12. 08:00–18:00" },
      { today: false, text: "středa 23. 12. 08:00–12:00 Jen dopoledne" },
      { today: false, text: "čtvrtek 24. 12. Zavřeno Státní svátek" },
      { today: false, text: "pátek 25. 12. Zavřeno Státní svátek" },
      { today: false, text: "sobota 26. 12. Zavřeno Státní svátek" },
      { today: false, text: "neděle 27. 12. Zavřeno" },
      { today: false, text: "pondělí 28. 12. 08:00–18:00" },
    ])
  })

  test("follows the device's colours unless the values force light or dark", () => {
    expect(renderHome()).not.toContain("data-color-scheme")
    expect(renderHome({ colorScheme: "dark" })).toContain(
      'data-color-scheme="dark"'
    )
    expect(renderHome({ colorScheme: "light" })).toContain(
      'data-color-scheme="light"'
    )
    expect(renderHome({ colorScheme: "pink" })).not.toContain(
      "data-color-scheme"
    )
  })
})

describe("basic menu page", () => {
  test("shows the chosen offer while it is live, with its validity in Prague", async () => {
    const html = await renderMenu()

    expect(
      [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/gu)].map(([, h]) => h)
    ).toEqual(["Polední &lt;b&gt;menu&lt;/b&gt;"])
    expect(html).toContain(">2. 12. 11:00–14:00</p>")
    expect(html).toContain(">Bistro Lípa</p>")
    expect(html).toContain('href="/bistro"')
    expect(html).toContain('href="https://finito.fit">Vytvořeno ve Finitu</a>')
  })

  test("shows sections and lines in order: a sold-out line struck through, hidden lines and empty sections left out", async () => {
    vi.mocked(loadSiteDeps).mockReturnValue(
      createTestDeps(testNoProductLibrary).deps
    )
    const html = await renderMenu()

    expect(
      [...html.matchAll(/<h3[^>]*>([^<]*)</gu)].map(([, section]) => section)
    ).toEqual(["Polévky", "Hlavní jídla"])
    expect(html).toMatch(
      /<span class="[^"]*text-muted-foreground">Vývar<\/span><span[^>]*>S nudlemi<\/span><span[^>]*><span class="[^"]*line-through">59\sKč<\/span><span[^>]*>vyprodáno<\/span><\/span>/u
    )
    expect(html.match(/vyprodáno/gu)).toHaveLength(1)
    expect(html).toContain(">Gulášovka</span>")
    expect(html).toMatch(/>69,50\sKč<\/span>/u)
    expect(html).toContain(">Řízek &lt;i&gt;s kaší&lt;/i&gt;</span>")
    expect(html).toMatch(/>14,90\s€<\/span>/u)
    for (const left of ["Chléb", "Dezerty", "Štrúdl"])
      expect(html).not.toContain(left)
    expect(html.indexOf("Vývar")).toBeLessThan(html.indexOf("Gulášovka"))
    // No library loaded: no pictures, the lines as before.
    expect(html).not.toContain("<img")
  })

  test("shows a line's library picture beside it, greyed when sold out, and none without one", async () => {
    const html = await renderMenu()

    expect(html.match(/<img /gu)).toHaveLength(1)
    expect(html).toMatch(
      /<span[^>]*>Vývar<\/span>.*?<\/div><img class="[^"]*opacity-50 grayscale" src="https:\/\/products\.test\/v1\/img\/broth\.3f9a-256\.webp" srcSet="https:\/\/products\.test\/v1\/img\/broth\.3f9a-256\.webp 256w, https:\/\/products\.test\/v1\/img\/broth\.3f9a-512\.webp 512w" sizes="[^"]+" alt="" width="160" height="160" loading="lazy" decoding="async"\/><\/li>/u
    )
    expect(html).toMatch(/<span[^>]*>Gulášovka<\/span>.*?<\/div><\/li>/u)
  })

  test("answers 200 with a note and a link back to the site while the offer is not live", async () => {
    for (const menu of [
      testOffer({ status: "draft" }),
      testOffer({ validTo: Date.UTC(2026, 11, 2, 9) }),
      testOffer({ validFrom: Date.UTC(2026, 11, 2, 11) }),
    ]) {
      const html = await renderMenu({ ...testBasicValues, menu })

      expect(html).toContain("Nabídka teď není k dispozici.")
      expect(html).not.toContain("<h2")
      expect(html).toContain('href="/bistro"')
    }
  })

  test("answers 404 while no offer is chosen", async () => {
    await expect(
      renderMenu({ ...testBasicValues, menu: null })
    ).rejects.toMatchObject(notFound)
    await expect(renderMenu({ name: "Bistro" })).rejects.toMatchObject(notFound)
  })
})
