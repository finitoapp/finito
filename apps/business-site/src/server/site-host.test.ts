import { describe, expect, test } from "vitest"
import { routeSiteRequest, sitePageUrl, siteUrl } from "./site-host"
import { testSlug } from "./site-test-fixtures"

const route = (host: string, pathname = "/", allowDevHosts = false) =>
  routeSiteRequest({ host, pathname, allowDevHosts })

const rewrite = (pathname: string) => ({ type: "rewrite", pathname })
const notFound = { type: "notFound" }

describe("routeSiteRequest", () => {
  test("serves a site at sites.finito.fit/<slug>, its one public address", () => {
    expect(siteUrl(testSlug("bistro"))).toBe("https://sites.finito.fit/bistro")
    expect(route("sites.finito.fit", "/bistro")).toEqual(rewrite("/s/bistro"))
    expect(route("Sites.Finito.fit:443", "/bistro-lipa")).toEqual(
      rewrite("/s/bistro-lipa")
    )
    // A fully qualified host, its trailing dot included.
    expect(route("sites.finito.fit.", "/bistro")).toEqual(rewrite("/s/bistro"))
  })

  test("serves a site's pages at sites.finito.fit/<slug>/<page>, a page one lowercase word", () => {
    expect(sitePageUrl(testSlug("bistro"), "menu")).toBe(
      "https://sites.finito.fit/bistro/menu"
    )
    expect(sitePageUrl(testSlug("bistro"), "")).toBe(
      "https://sites.finito.fit/bistro"
    )
    expect(route("sites.finito.fit", "/bistro/menu")).toEqual(
      rewrite("/s/bistro/menu")
    )
    // Any word: the page answers 404 for one its template lacks.
    expect(route("sites.finito.fit", "/bistro/x")).toEqual(
      rewrite("/s/bistro/x")
    )
    // A site whose slug is `menu` keeps its own address and pages.
    expect(route("sites.finito.fit", "/menu")).toEqual(rewrite("/s/menu"))
    expect(route("sites.finito.fit", "/menu/menu")).toEqual(
      rewrite("/s/menu/menu")
    )
  })

  test("serves a site's API at sites.finito.fit/<slug>/api", () => {
    expect(route("sites.finito.fit", "/bistro/api")).toEqual(
      rewrite("/api/sites/bistro")
    )
    expect(route("sites.finito.fit", "/bistro/api/pair")).toEqual(
      rewrite("/api/sites/bistro/pair")
    )
    expect(route("sites.finito.fit.", "/bistro/api/content")).toEqual(
      rewrite("/api/sites/bistro/content")
    )
  })

  test("passes the admin API, and redirects the root to finito.fit", () => {
    expect(route("sites.finito.fit", "/api/admin/sites")).toEqual({
      type: "pass",
    })
    expect(route("sites.finito.fit", "/")).toEqual({
      type: "redirect",
      url: "https://finito.fit",
    })
  })

  test("answers 404 on sites.finito.fit for the internal routes and any other path", () => {
    for (const pathname of [
      "/api/sites",
      "/api/sites/bistro",
      "/api/sites/bistro/pair",
      "/api/sites/bistro/content",
      "/api",
      "/api/admin",
      "/api/other",
      "/s/bistro",
      "/s/bistro/menu",
      "/s/menu",
      "/s",
      "/bistro/",
      "/bistro/menu/",
      "/bistro/menu/x",
      "/bistro/x/menu",
      "/bistro/Menu",
      "/bistro/menu1",
      "/bistro/api/",
      "/bistro/api/pair/x",
      "/bistro/api/Pair",
      "/admin/menu",
      "/admin/api",
      "/ab/menu",
      "/Bistro",
      "/admin",
      "/ab",
      "/xn--bistro",
      "/bistro_1",
      "/%62istro",
      "/favicon.ico",
    ])
      expect(route("sites.finito.fit", pathname), pathname).toEqual(notFound)
  })

  test("routes dev and preview hosts like sites.finito.fit outside production only", () => {
    for (const host of [
      "localhost:3000",
      "127.0.0.1:3000",
      "finito-business-site-git-x.vercel.app",
    ]) {
      expect(route(host, "/bistro", true), host).toEqual(rewrite("/s/bistro"))
      expect(route(host, "/bistro/menu", true), host).toEqual(
        rewrite("/s/bistro/menu")
      )
      expect(route(host, "/bistro/api/pair", true), host).toEqual(
        rewrite("/api/sites/bistro/pair")
      )
      expect(route(host, "/api/admin/sites", true), host).toEqual({
        type: "pass",
      })
      expect(route(host, "/", true), host).toEqual({
        type: "redirect",
        url: "https://finito.fit",
      })
      for (const pathname of ["/s/bistro", "/api/sites/bistro", "/bistro/x/y"])
        expect(route(host, pathname, true), `${host}${pathname}`).toEqual(
          notFound
        )
      for (const pathname of [
        "/bistro",
        "/bistro/menu",
        "/bistro/api",
        "/api/admin/sites",
        "/",
      ])
        expect(route(host, pathname, false), `${host}${pathname}`).toEqual(
          notFound
        )
    }
    // Real hosts route the same way in previews.
    expect(route("sites.finito.fit", "/bistro", true)).toEqual(
      rewrite("/s/bistro")
    )
    expect(route("bistro.finito.fit", "/", true)).toEqual(rewrite("/s/bistro"))
  })

  test("still serves a dormant <slug>.finito.fit host's pages and API, and nothing else", () => {
    expect(route("bistro.finito.fit")).toEqual(rewrite("/s/bistro"))
    expect(route("Bistro.Finito.fit:443")).toEqual(rewrite("/s/bistro"))
    expect(route("bistro.finito.fit.")).toEqual(rewrite("/s/bistro"))
    expect(route("bistro.finito.fit", "/menu")).toEqual(
      rewrite("/s/bistro/menu")
    )
    expect(route("bistro.finito.fit", "/api")).toEqual(
      rewrite("/api/sites/bistro")
    )
    expect(route("bistro.finito.fit", "/api/content")).toEqual(
      rewrite("/api/sites/bistro/content")
    )
    for (const pathname of [
      "/s/other",
      "/other/menu",
      "/api/admin/sites",
      "/api/sites/other",
      "/menu/",
    ])
      expect(route("bistro.finito.fit", pathname), pathname).toEqual(notFound)
  })

  test("answers 404 for the apex, other domains and reserved or malformed slugs", () => {
    for (const host of [
      "finito.fit",
      "app.finito.fit",
      "www.finito.fit",
      "ab.finito.fit",
      "-bistro.finito.fit",
      "xn--bistro.finito.fit",
      "a.bistro.finito.fit",
      "bistro_1.finito.fit",
      "bistro.finito.fit.evil.com",
      "bistrofinito.fit",
      "bistro.finito.fit..",
      "localhost:3000",
      "",
    ])
      expect(route(host), host).toEqual(notFound)
  })
})
