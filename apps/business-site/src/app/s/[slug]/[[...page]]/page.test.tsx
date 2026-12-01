import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import type { SiteDeps } from "../../../../server/site-deps"
import { loadSiteDeps } from "../../../../server/site-deps"
import {
  createTestDeps,
  seedSite,
  testBasicValues,
  testContent,
  testNow,
} from "../../../../server/site-test-fixtures"
import SitePage, { generateMetadata } from "./page"

vi.mock("../../../../server/site-deps", () => ({ loadSiteDeps: vi.fn() }))

/** Serves a store holding `bistro`, its content pushed unless `null`. */
const serve = async (
  content: Parameters<typeof testContent>[0] | null = testBasicValues,
  overrides: Partial<Parameters<typeof testContent>[1]> = {}
) => {
  const { deps, entries } = createTestDeps()
  await seedSite(
    deps,
    "bistro",
    content === null ? undefined : testContent(content, overrides)
  )
  vi.mocked(loadSiteDeps).mockReturnValue(deps)
  return { deps, entries }
}

const props = (slug: string, page?: ReadonlyArray<string>) => ({
  params: Promise.resolve({ slug, page }),
})
const render = async (slug = "bistro", page?: ReadonlyArray<string>) =>
  renderToStaticMarkup(await SitePage(props(slug, page)))

const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }

describe("business site page", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: testNow })
    await serve()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test("renders the template's home and menu pages from the last push", async () => {
    const home = await render()
    expect(home).toContain(">Bistro Lípa</h1>")
    expect(home).toContain('href="/bistro/menu"')

    const menu = await render("bistro", ["menu"])
    expect(menu).toContain(">Polední &lt;b&gt;menu&lt;/b&gt;</h2>")
    expect(menu).toContain('href="/bistro"')
  })

  test("answers 404 for a slug no site holds, a site taken down, no push or an unpublished one", async () => {
    await expect(render("kavarna")).rejects.toMatchObject(notFound)
    await expect(render("Bistro")).rejects.toMatchObject(notFound)
    await expect(render("admin")).rejects.toMatchObject(notFound)

    const { entries } = await serve()
    entries.set("bs:blocked:bistro", "1")
    await expect(render()).rejects.toMatchObject(notFound)
    await expect(render("bistro", ["menu"])).rejects.toMatchObject(notFound)

    await serve(null)
    await expect(render()).rejects.toMatchObject(notFound)

    await serve(testBasicValues, { published: false })
    await expect(render()).rejects.toMatchObject(notFound)
    await expect(render("bistro", ["menu"])).rejects.toMatchObject(notFound)
  })

  test("answers 404 for a page the template lacks, and for the menu page without a menu", async () => {
    for (const page of [
      ["x"],
      ["api"],
      ["constructor"],
      ["menu", "x"],
      ["toString"],
    ])
      await expect(
        render("bistro", page),
        page.join("/")
      ).rejects.toMatchObject(notFound)

    await serve({ ...testBasicValues, menu: null })
    expect(await render()).not.toContain('href="/bistro/menu"')
    await expect(render("bistro", ["menu"])).rejects.toMatchObject(notFound)
  })

  test("throws when the store fails, so ISR keeps serving the last good page", async () => {
    const { deps } = await serve()
    const failing: SiteDeps = {
      ...deps,
      store:
        deps.store === null
          ? null
          : {
              ...deps.store,
              readContent: async () => {
                throw new Error("Upstash GET failed.")
              },
            },
    }
    vi.mocked(loadSiteDeps).mockReturnValue(failing)

    await expect(render()).rejects.toThrow("Upstash GET failed.")
    await expect(generateMetadata(props("bistro"))).rejects.toThrow(
      "Upstash GET failed."
    )

    vi.mocked(loadSiteDeps).mockReturnValue({ ...deps, store: null })
    await expect(render()).rejects.toThrow("No business site store")
  })

  test("titles every page by the site, and points its canonical link at the page's public address", async () => {
    expect(await generateMetadata(props("bistro"))).toEqual({
      title: "Bistro Lípa",
      description: "Polévky a chleba",
      alternates: { canonical: "https://sites.finito.fit/bistro" },
    })
    expect(await generateMetadata(props("bistro", ["menu"]))).toEqual({
      title: "Bistro Lípa",
      description: "Polévky a chleba",
      alternates: { canonical: "https://sites.finito.fit/bistro/menu" },
    })

    await serve({ about: "Polévky." })
    expect(await generateMetadata(props("bistro"))).toEqual({
      title: "bistro",
      description: "Polévky.",
      alternates: { canonical: "https://sites.finito.fit/bistro" },
    })
    await serve({})
    expect(await generateMetadata(props("bistro"))).toMatchObject({
      title: "bistro",
      description: undefined,
    })
  })
})
