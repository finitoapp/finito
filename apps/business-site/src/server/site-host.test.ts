import { describe, expect, test } from "vitest"
import { routeSiteRequest, siteMenuUrl, siteUrl } from "./site-host"
import { testSlug } from "./site-test-fixtures"

const route = (host: string, pathname = "/", allowDevHosts = false) =>
  routeSiteRequest({ host, pathname, allowDevHosts })

describe("routeSiteRequest", () => {
  test("serves a site at sites.finito.fit/<slug>, its one public address", () => {
    expect(siteUrl(testSlug("bistro"))).toBe("https://sites.finito.fit/bistro")
    expect(route("sites.finito.fit", "/bistro")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
    expect(route("Sites.Finito.fit:443", "/bistro-lipa")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro-lipa",
    })
    // A fully qualified host, its trailing dot included.
    expect(route("sites.finito.fit.", "/bistro")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
  })

  test("serves a site's offers at sites.finito.fit/<slug>/menu", () => {
    expect(siteMenuUrl(testSlug("bistro"))).toBe(
      "https://sites.finito.fit/bistro/menu"
    )
    expect(route("sites.finito.fit", "/bistro/menu")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro/menu",
    })
    // A site whose slug is `menu` keeps its own address and offers.
    expect(route("sites.finito.fit", "/menu")).toEqual({
      type: "rewrite",
      pathname: "/s/menu",
    })
    expect(route("sites.finito.fit", "/menu/menu")).toEqual({
      type: "rewrite",
      pathname: "/s/menu/menu",
    })
  })

  test("serves the API on sites.finito.fit and redirects its root to finito.fit", () => {
    expect(route("sites.finito.fit", "/api/sites")).toEqual({ type: "pass" })
    expect(route("sites.finito.fit", "/api/sites/bistro")).toEqual({
      type: "pass",
    })
    expect(route("sites.finito.fit.", "/api/sites")).toEqual({ type: "pass" })
    expect(route("sites.finito.fit", "/")).toEqual({
      type: "redirect",
      url: "https://finito.fit",
    })
  })

  test("answers 404 on sites.finito.fit for /s/<slug> and any other path", () => {
    for (const pathname of [
      "/s/bistro",
      "/s/bistro/menu",
      "/s/menu",
      "/s",
      "/bistro/",
      "/bistro/menu/",
      "/bistro/menu/x",
      "/bistro/x/menu",
      "/bistro/Menu",
      "/bistro/x",
      "/admin/menu",
      "/ab/menu",
      "/Bistro",
      "/admin",
      "/api",
      "/ab",
      "/xn--bistro",
      "/bistro_1",
      "/%62istro",
      "/favicon.ico",
    ])
      expect(route("sites.finito.fit", pathname), pathname).toEqual({
        type: "notFound",
      })
  })

  test("routes dev and preview hosts like sites.finito.fit outside production only", () => {
    for (const host of [
      "localhost:3000",
      "127.0.0.1:3000",
      "finito-business-site-git-x.vercel.app",
    ]) {
      expect(route(host, "/bistro", true), host).toEqual({
        type: "rewrite",
        pathname: "/s/bistro",
      })
      expect(route(host, "/api/sites", true), host).toEqual({ type: "pass" })
      expect(route(host, "/", true), host).toEqual({
        type: "redirect",
        url: "https://finito.fit",
      })
      expect(route(host, "/bistro/menu", true), host).toEqual({
        type: "rewrite",
        pathname: "/s/bistro/menu",
      })
      for (const pathname of ["/s/bistro", "/s/bistro/menu", "/bistro/x"])
        expect(route(host, pathname, true), `${host}${pathname}`).toEqual({
          type: "notFound",
        })
      for (const pathname of [
        "/bistro",
        "/bistro/menu",
        "/api/sites",
        "/",
        "/s/bistro",
      ])
        expect(route(host, pathname, false), `${host}${pathname}`).toEqual({
          type: "notFound",
        })
    }
    // Real hosts route the same way in previews.
    expect(route("sites.finito.fit", "/bistro", true)).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
    expect(route("bistro.finito.fit", "/", true)).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
  })

  test("still rewrites a dormant <slug>.finito.fit host to its page, and any other path under it", () => {
    expect(route("bistro.finito.fit")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
    expect(route("Bistro.Finito.fit:443")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
    expect(route("bistro.finito.fit.")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro",
    })
    expect(route("bistro.finito.fit", "/menu")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro/menu",
    })
    expect(route("bistro.finito.fit", "/s/other")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro/s/other",
    })
    expect(route("bistro.finito.fit", "/api/sites")).toEqual({
      type: "rewrite",
      pathname: "/s/bistro/api/sites",
    })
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
      expect(route(host), host).toEqual({ type: "notFound" })
  })
})
