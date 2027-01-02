import { existsSync, readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import appConfig from "../../web-app/vercel.json"
import landingConfig from "../vercel.json"
import {
  type LandingDocument,
  landingDocuments,
  landingLanguages,
  landingRoute,
  siteDocumentPaths,
  siteDocuments,
} from "./core/landing-documents.ts"
import { documentMetadata } from "./core/landing-head.ts"
import { generateHelpSlugParams } from "./core/landing-route.ts"
import {
  type LandingSite,
  landingOrigin,
  landingSites,
} from "./core/landing-sites.ts"
import { helpSlugs } from "./features/help/help-guide.ts"
import {
  documentLinks,
  misroutedLinks,
  renderLandingDocument,
} from "./testing/landing-document.tsx"

/** The documents only Finito's build has, its routes `page.finito.tsx`. */
const finitoOnly = new Set<LandingDocument>(
  siteDocuments(landingSites.finito.paths).filter(
    (document) => !siteDocuments(landingSites.payky.paths).includes(document)
  )
)

/**
 * The route file that exports `address` of `site`: the address less the
 * `basePath`, Czech under `(cs)`, English and Slovak under `[lang]`, a help
 * guide's slug as `[slug]`. A Finito-only document's is `page.finito.tsx`,
 * which only Finito's `pageExtensions` read (next.config.ts).
 */
const routeFile = (
  site: LandingSite,
  document: LandingDocument,
  address: string
): string => {
  const base = site.paths.home.cs === "/" ? "" : site.paths.home.cs
  const [first, ...rest] = address.slice(base.length).split("/").filter(Boolean)
  const segments =
    first === "en" || first === "sk"
      ? ["[lang]", ...rest]
      : ["(cs)", ...(first === undefined ? [] : [first]), ...rest]
  const folders = document.startsWith("help/")
    ? [...segments.slice(0, -1), "[slug]"]
    : segments
  const page = finitoOnly.has(document) ? "page.finito.tsx" : "page.tsx"
  return new URL(`app/${[...folders, page].join("/")}`, import.meta.url)
    .pathname
}

/**
 * The file the static export writes for a route (`cleanUrls` serves it
 * without `.html`): `index.html` for the root, `en.html` for `/en`.
 */
const exportedFile = (site: LandingSite, address: string): string => {
  const base = site.paths.home.cs === "/" ? "" : site.paths.home.cs
  const route = address.slice(base.length)
  return route === "" || route === "/" ? "index.html" : `${route.slice(1)}.html`
}

interface Rewrite {
  readonly source: string
  readonly destination: string
  readonly has?: ReadonlyArray<{
    readonly type: string
    readonly value: string
  }>
}

/** The first rewrite of `rewrites` that answers `source` on `host`. */
const rewriteFor = (
  rewrites: ReadonlyArray<Rewrite>,
  source: string,
  host: string
) =>
  rewrites.find(
    (candidate) =>
      candidate.source === source &&
      (!candidate.has ||
        candidate.has.every(
          (condition) =>
            condition.type === "host" &&
            new RegExp(`^(?:${condition.value})$`, "u").test(host)
        ))
  )

describe("landing deployment", () => {
  test("serves every prerendered language and document at its existing address", () => {
    // Payky's under /landing, Finito's at the root (landing/0013): a route
    // per address, which the static export writes to a file of its own.
    for (const site of Object.values(landingSites)) {
      for (const document of siteDocuments(site.paths)) {
        for (const language of landingLanguages) {
          const address = siteDocumentPaths(site.paths, document)?.[language]
          expect(address).toBeDefined()
          expect(existsSync(routeFile(site, document, address ?? ""))).toBe(
            true
          )
          expect(exportedFile(site, address ?? "")).toMatch(/\.html$/u)
        }
      }
    }
    // The help guides' routes export every guide.
    expect(generateHelpSlugParams()).toEqual(
      helpSlugs.map((slug) => ({ slug }))
    )
    // Files served without `.html`, Payky's from under /landing.
    expect(landingConfig.cleanUrls).toBe(true)
    expect(landingConfig.outputDirectory).toBe("out")
    expect(landingConfig.rewrites).toContainEqual({
      source: "/landing",
      destination: "/",
    })
    expect(landingConfig.rewrites).toContainEqual({
      source: "/landing/:path*",
      destination: "/:path*",
    })
  })

  // The card terminal documentation is Finito's alone (landing/0015): three
  // addresses at finito.fit's root, none under Payky's /landing.
  test("serves the card terminal documentation at Finito's addresses only", () => {
    expect(siteDocuments(landingSites.finito.paths)).toContain("terminal")
    expect(siteDocuments(landingSites.payky.paths)).not.toContain("terminal")
    expect(finitoOnly).toContain("terminal")
    expect(
      ["/terminal", "/en/terminal", "/sk/terminal"].map((address) =>
        existsSync(routeFile(landingSites.finito, "terminal", address))
      )
    ).toEqual([true, true, true])
    expect(
      existsSync(new URL("app/(cs)/terminal/page.tsx", import.meta.url))
    ).toBe(false)
  })

  // The EET certificate handoff is Finito's alone (eet/0016): the address
  // its app names, finito.fit/eet, and its languages, none under /landing.
  test("serves the certificate handoff at Finito's addresses only", () => {
    expect(siteDocuments(landingSites.finito.paths)).toContain("certificate")
    expect(siteDocuments(landingSites.payky.paths)).not.toContain("certificate")
    expect(finitoOnly).toContain("certificate")
    expect(
      ["/eet", "/en/eet", "/sk/eet"].map((address) =>
        existsSync(routeFile(landingSites.finito, "certificate", address))
      )
    ).toEqual([true, true, true])
  })

  // The help center is Finito's alone (landing/0018): its index and every
  // guide at finito.fit's root, in every language, none under /landing.
  test("serves the help center at Finito's addresses only", () => {
    expect(siteDocuments(landingSites.finito.paths)).toContain("help")
    expect(siteDocuments(landingSites.payky.paths)).not.toContain("help")
    expect(finitoOnly).toContain("help")
    for (const address of ["/napoveda", "/en/napoveda/instalace"]) {
      const document = address.endsWith("instalace") ? "help/instalace" : "help"
      expect(
        existsSync(routeFile(landingSites.finito, document, address))
      ).toBe(true)
    }
    expect(
      siteDocuments(landingSites.finito.paths)
        .filter((document) => document.startsWith("help"))
        .every((document) => finitoOnly.has(document))
    ).toBe(true)
  })

  // Getting started is Finito's alone (landing/0021), and the two guides it
  // took over send their readers to its sections, in their language.
  test("serves getting started at Finito's addresses only, where its guides were too", () => {
    expect(siteDocuments(landingSites.finito.paths)).toContain("start")
    expect(siteDocuments(landingSites.payky.paths)).not.toContain("start")
    expect(
      ["/zaciname", "/en/zaciname", "/sk/zaciname"].map((address) =>
        existsSync(routeFile(landingSites.finito, "start", address))
      )
    ).toEqual([true, true, true])
    expect(landingConfig.redirects).toEqual(
      expect.arrayContaining([
        {
          source: "/napoveda/prvni-spusteni",
          destination: "/zaciname#podnik",
          permanent: true,
        },
        {
          source: "/en/napoveda/prvni-platba",
          destination: "/en/zaciname#platba",
          permanent: true,
        },
      ])
    )
  })

  // Published before the guide took in document numbers too.
  test("leads the payment numbering guide's old address to its new one", () => {
    expect(landingConfig.redirects).toEqual(
      expect.arrayContaining(
        ["", "/en", "/sk"].map((language) => ({
          source: `${language}/napoveda/cislovani-plateb`,
          destination: `${language}/napoveda/cislovani-dokladu`,
          permanent: true,
        }))
      )
    )
  })

  test.each([
    ["finito.fit", "https://app.finito.fit"],
    ["www.finito.fit", "https://app.finito.fit"],
    ["finito-landing.vercel.app", "https://app.finito.fit"],
    ["edge.finito.fit", "https://edge.app.finito.fit"],
    ["finito-landing-edge.vercel.app", "https://edge.app.finito.fit"],
    [
      "finito-landing-edge-epz6asvwq-josef-ks-projects.vercel.app",
      "https://edge.app.finito.fit",
    ],
  ])("answers Finito's Lightning address on %s from %s", (host, app) => {
    const source = "/.well-known/lnurlp/donate"
    expect(rewriteFor(landingConfig.rewrites, source, host)?.destination).toBe(
      `${app}${source}`
    )
  })

  test.each([
    ["finito.fit", "https://app.finito.fit"],
    ["edge.finito.fit", "https://edge.app.finito.fit"],
    ["finito-landing-edge-git-x.vercel.app", "https://edge.app.finito.fit"],
  ])(
    "leads the one address of the QR codes on %s to each device's own way to install",
    (host, app) => {
      const destinationFor = (source: string, userAgent: string) =>
        landingConfig.redirects.find(
          (redirect) =>
            redirect.source === source &&
            (!("has" in redirect) ||
              (redirect.has ?? []).every(({ type, value }) =>
                new RegExp(`^(?:${value})$`, "u").test(
                  type === "host" ? host : userAgent
                )
              ))
        )?.destination
      const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140.0"
      const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)"
      const computer = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0"

      for (const [source, lang, section] of [
        ["/app", "cs", "/#download"],
        ["/:lang(en|sk)/app", ":lang", "/:lang#download"],
      ] as const) {
        expect(destinationFor(source, android)).toBe(
          landingSites.finito.googlePlayUrl
        )
        expect(destinationFor(source, iphone)).toBe(
          `${app}/install?lang=${lang}`
        )
        expect(destinationFor(source, computer)).toBe(section)
      }
    }
  )

  test.each([
    ["https://app.finito.fit", "https://finito.fit"],
    ["https://edge.app.finito.fit", "https://edge.finito.fit"],
    ["http://localhost:8081", "https://finito.fit"],
  ])(
    "puts the landing beside the app at %s on %s in its QR codes",
    (appOrigin, origin) => {
      expect(landingOrigin({ ...landingSites.finito, appOrigin })).toBe(origin)
    }
  )

  test("caches the build's assets for a year, as their names change with their content", () => {
    for (const source of ["/_next/static/(.*)", "/landing/_next/static/(.*)"]) {
      expect(landingConfig.headers).toContainEqual({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      })
    }
  })

  test("proxies landing pages, assets and sitemap before the app fallback", () => {
    const fallback = appConfig.rewrites.findIndex(
      (route) => route.destination === "/index.html"
    )
    // `/landing.txt` is the home page's payload, which the router asks for
    // there rather than under the `basePath` (landing/0022).
    for (const source of [
      "/landing",
      "/landing.txt",
      "/landing/:path*",
      "/sitemap.xml",
    ]) {
      const index = appConfig.rewrites.findIndex(
        (route) => route.source === source
      )
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThan(fallback)
      expect(appConfig.rewrites[index]?.destination).toMatch(/^https:\/\//)
    }
    // Everything under /landing, Payky's pages, their payloads and the
    // assets, and finito.fit's public files too, from the build's root.
    const assets = landingConfig.rewrites.findIndex(
      (route) => route.source === "/landing/:path*"
    )
    expect(landingConfig.rewrites[assets]?.destination).toBe("/:path*")
    expect(landingConfig.rewrites).toContainEqual({
      source: "/landing.txt",
      destination: "/index.txt",
    })
  })

  // landing/0022: a link to one of the landing's documents moves there
  // through Next's router, which takes the address without Payky's
  // `basePath` and prefetches the page; the app, which shares payky.me,
  // and every other address stay links to other documents.
  test("moves between the landing's documents through the router, never to the app", () => {
    for (const language of landingLanguages) {
      for (const document of landingDocuments) {
        const html = renderLandingDocument(language, document)
        expect(html).not.toContain("speculationrules")
        // index.css scrolls smoothly; the router jumps when it scrolls a move.
        expect(html).toContain(
          `<html lang="${language}" data-scroll-behavior="smooth"`
        )
        expect(misroutedLinks(html)).toEqual([])
        expect(documentLinks(html).some((link) => link.router)).toBe(true)
      }
    }
    expect(landingRoute("/landing")).toBe("/")
    expect(landingRoute("/landing/en/eet-2-0")).toBe("/en/eet-2-0")
    expect(landingRoute("/landing#contact")).toBe("/#contact")
    for (const href of [
      "/",
      "/onboarding?lang=en",
      "/landingx",
      "/landing/pwa-icon.svg",
      "#download",
      "https://payky.me/landing",
      "https://github.com/finitoapp/finito",
    ]) {
      expect(landingRoute(href)).toBeUndefined()
    }
  })

  test("installs the existing app from the public origin", () => {
    const html = renderLandingDocument("en")
    expect(html).toContain(
      '<link rel="manifest" href="/manifest.webmanifest"/>'
    )
    expect(html).not.toContain('href="/landing/manifest.webmanifest"')
  })

  test("serves the logo and favicon from the landing namespace", () => {
    const icon = readFileSync(
      new URL("../public/pwa-icon.svg", import.meta.url),
      "utf8"
    )
    expect(icon).toContain("<svg")
    for (const document of landingDocuments) {
      expect(documentMetadata(document, "en").icons).toEqual(
        expect.objectContaining({
          icon: expect.objectContaining({ url: "/landing/pwa-icon.svg" }),
        })
      )
      const html = renderLandingDocument("en", document)
      expect(html).toContain('src="/landing/pwa-icon.svg"')
      expect(html).not.toContain('src="/pwa-icon.svg"')
    }
  })

  test.each([
    ["edge.payky.me", "payky-landing-edge"],
    ["payky-edge.vercel.app", "payky-landing-edge"],
    ["payky-edge-josef-ks-projects.vercel.app", "payky-landing-edge"],
    ["payky-edge-git-main-josef-ks-projects.vercel.app", "payky-landing-edge"],
    ["payky-edge-epz6asvwq-josef-ks-projects.vercel.app", "payky-landing-edge"],
    ["payky.me", "payky-landing"],
    ["payky-app.vercel.app", "payky-landing"],
    ["payky-josef-ks-projects.vercel.app", "payky-landing"],
    ["payky-git-production-josef-ks-projects.vercel.app", "payky-landing"],
  ])("pairs %s with %s", (host, upstream) => {
    for (const source of [
      "/landing",
      "/landing.txt",
      "/landing/:path*",
      "/sitemap.xml",
    ]) {
      const route = appConfig.rewrites.find(
        (candidate) =>
          candidate.source === source &&
          (!candidate.has ||
            candidate.has.every(
              (condition) =>
                condition.type === "host" &&
                new RegExp(`^(?:${condition.value})$`, "u").test(host)
            ))
      )
      expect(route?.destination).toBe(`https://${upstream}.vercel.app${source}`)
    }
  })
})
