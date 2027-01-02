import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

// This build presents Finito, as the finito-landing projects build it.
vi.mock("@/core/app-env.ts", () => ({
  appEnv: {
    PAYKY_LANDING_BRAND: "finito",
    VITE_PAYKY_API_BASE_URL: undefined,
  },
}))

const { landingDocuments, landingLanguages, landingRoute } = await import(
  "@/core/landing-documents.ts"
)
const { renderRobots, renderSitemap } = await import("@/core/landing-head.ts")
const { documentLinks, misroutedLinks, renderLandingDocument } = await import(
  "@/testing/landing-document.tsx"
)
const { landingResources } = await import("@/core/landing-copy.ts")
const { landingSite } = await import("@/core/landing-site.ts")
const { default: GlobalNotFound } = await import("@/app/global-not-found.tsx")
const { saleWaysFrames } = await import(
  "@/features/landing/landing-sale-ways-frames.ts"
)
const { helpSlugs } = await import("@/features/help/help-guide.ts")
const { helpGuides } = await import("@/features/help/help-guides.ts")

describe("Finito's landing", () => {
  test("lives at the root of finito.fit", () => {
    const html = renderLandingDocument("cs")

    expect(html).toContain('<link rel="canonical" href="https://finito.fit/"/>')
    expect(html).toContain('hrefLang="en" href="https://finito.fit/en"')
    expect(
      renderLandingDocument("sk", "eet").includes(
        '<link rel="canonical" href="https://finito.fit/sk/eet-2-0"/>'
      )
    ).toBe(true)
    expect(renderSitemap()).toContain(
      "<loc>https://finito.fit/en/jak-to-funguje</loc>"
    )
    expect(renderRobots()).toContain("Sitemap: https://finito.fit/sitemap.xml")
  })

  test("names Finito and none of Payky's hosts", () => {
    for (const document of landingDocuments) {
      for (const language of ["cs", "en", "sk"] as const) {
        const html = renderLandingDocument(language, document)
        expect(html).toContain("Finito")
        expect(html).not.toMatch(/\bPayky\b|payky\.me/u)
      }
    }
  })

  // The address Google Play's listing links to, which must show the policy
  // itself rather than a page leading to it (landing/0014).
  test("serves its privacy policy at finito.fit/en/privacy", () => {
    const html = renderLandingDocument("en", "privacy")

    expect(html).toContain(
      '<link rel="canonical" href="https://finito.fit/en/privacy"/>'
    )
    expect(html).toContain("Finito Privacy Policy")
    expect(html).toContain("1. DATA COLLECTION")
    expect(html).toContain('href="https://finito.fit/en#contact"')
  })

  // The documentation Comgate certifies Finito by, Finito's alone
  // (landing/0015).
  test("serves its card terminal documentation at finito.fit/terminal", () => {
    expect(landingDocuments).toContain("terminal")
    const html = renderLandingDocument("cs", "terminal")
    const body = html.split("<body>")[1]
    const data: unknown = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">(.*?)<\/script>/su
      )?.[1] ?? "null"
    )

    expect(html).toContain(
      '<link rel="canonical" href="https://finito.fit/terminal"/>'
    )
    expect(html).toContain(
      '<link rel="alternate" hrefLang="sk" href="https://finito.fit/sk/terminal"/>'
    )
    expect(html).toContain(
      `<title>${landingResources.cs["landing.terminal.meta.title"]}</title>`
    )
    expect(data).toEqual([
      expect.objectContaining({
        "@type": "FAQPage",
        mainEntity: expect.arrayContaining([
          expect.objectContaining({
            name: landingResources.cs[
              "landing.terminal.faq.cardNumber.question"
            ],
          }),
        ]),
      }),
    ])
    expect(body).toContain(
      landingResources.cs["landing.terminal.faq.cardNumber.answer"]
    )
    // The app's own labels, as the screenshots show them.
    expect(body).toContain(landingResources.cs["paymentWait.cardPaid.action"])
    expect(renderSitemap()).toContain(
      "<loc>https://finito.fit/en/terminal</loc>"
    )
    for (const document of landingDocuments) {
      const footer = renderLandingDocument("en", document)
        .split("<body>")[1]
        ?.split("<footer")[1]
      expect(footer).toContain('href="/en/terminal"')
    }
  })

  // The address the app's EET setup sends a merchant to (eet/0016): the
  // guide prerendered, the tool's steps outlined until it loads.
  test("serves the certificate handoff at finito.fit/eet", () => {
    expect(landingDocuments).toContain("certificate")
    const html = renderLandingDocument("cs", "certificate")
    const body = html.split("<body>")[1]

    expect(html).toContain(
      '<link rel="canonical" href="https://finito.fit/eet"/>'
    )
    expect(html).toContain(
      '<link rel="alternate" hrefLang="en" href="https://finito.fit/en/eet"/>'
    )
    expect(html).toContain(
      `<title>${landingResources.cs["landing.certificate.meta.title"]}</title>`
    )
    expect(body).toContain(landingResources.cs["landing.certificate.title"])
    expect(body).toContain(
      landingResources.cs["landing.certificate.file.title"]
    )
    expect(body).toContain("VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT")
    expect(body).toContain(
      'href="https://mojedane.gov.cz/pmd/home/prihlaseni-do-dis"'
    )
    expect(renderSitemap()).toContain("<loc>https://finito.fit/sk/eet</loc>")
  })

  // The page's steps are short; the guide has the screens (landing/0031).
  test("leads from the EET page's steps to the guide on setting it up", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const setup = renderLandingDocument(language, "eet")
        .split('id="setup"')[1]
        ?.split("</section>")[0]

      expect(setup).toContain(
        landingResources[language]["landing.eet.setup.documents.title"]
      )
      expect(setup).toContain(
        `href="${landingSite.paths.help?.[language]}/nastaveni-eet"`
      )
    }
  })

  // Card payments, their price and that they are optional (landing/0030).
  test("presents card payments and their price on its home page", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const copy = landingResources[language]
      const body = renderLandingDocument(language).split("<body>")[1]
      const data = renderLandingDocument(language).match(
        /<script type="application\/ld\+json">(.*?)<\/script>/su
      )?.[1]

      for (const key of [
        "landing.options.card.title",
        "landing.options.card.price",
        "landing.options.card.terminalPrice",
        "landing.options.card.point.freeTerminal",
        "landing.options.card.point.devices",
      ] as const) {
        expect(body).toContain(copy[key])
      }
      expect(body).toContain(`href="${landingSite.paths.terminal?.[language]}"`)
      expect(data).toContain(copy["landing.faq.card.question"])
      expect(body).not.toContain(copy["landing.faq.terminal.answer"])
      expect(body).not.toContain(copy["landing.faq.catch.answer"])
    }
  })

  // The condition of the free app stands beside its price (landing/0030).
  test("offers the whole app free with two add-ons on its home page", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const copy = landingResources[language]
      const html = renderLandingDocument(language)
      const options = html.split('id="options"')[1]?.split("</section>")[0]

      for (const key of [
        "landing.options.promise.contract",
        "landing.options.promise.data",
        "landing.options.promise.privacy",
        "landing.options.base.title",
        "landing.options.base.price",
        "landing.options.base.note",
        "landing.options.card.title",
        "landing.options.care.title",
        "landing.options.care.price",
        "landing.options.care.note",
        "landing.options.care.point.servers",
        "landing.options.care.point.support",
      ] as const) {
        expect(options).toContain(copy[key])
      }
      expect(
        [...(options ?? "").matchAll(/<a [^>]*href="([^"]+)"/gu)].map(
          (match) => match[1]
        )
      ).toEqual([
        "#download",
        landingSite.paths.terminal?.[language],
        "#contact",
        "#contact",
        "#contact",
      ])
      expect(html).toContain('id="download"')
      expect(html).toContain('id="contact"')
    }
  })

  // Documents are a Czech business's only.
  test("shows the receipt on paper and on the phone on its home page, but not on the Slovak one", () => {
    for (const language of ["cs", "en"] as const) {
      const body = renderLandingDocument(language).split("<body>")[1] ?? ""

      // The same receipt twice, as the app prints it.
      expect(body.match(/Zjednodušený daňový doklad/gu)).toHaveLength(2)
      for (const guide of ["tiskarna-uctenek", "uctenka-do-mobilu"]) {
        expect(body).toContain(
          `href="${landingSite.paths.help?.[language]}/${guide}"`
        )
      }
    }
    expect(renderLandingDocument("sk")).not.toContain('id="receipts"')
  })

  test("hands the month to the accountant on its home page, but not on the Slovak one", () => {
    for (const language of ["cs", "en"] as const) {
      const body = renderLandingDocument(language).split("<body>")[1]

      expect(body).toContain("doklady-souhrn-")
      expect(body).toContain(
        `href="${landingSite.paths.help?.[language]}/podklady-pro-ucetni"`
      )
    }
    expect(renderLandingDocument("sk")).not.toContain('id="accountant"')
  })

  test("has every step of the three ways of selling in its home page", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const html = renderLandingDocument(language)

      for (const key of [
        "landing.flows.amount.step3.title",
        "landing.flows.bill.step2.title",
        "landing.flows.tables.step4.title",
      ] as const) {
        expect(html).toContain(
          landingResources[language][key].replaceAll("'", "&#x27;")
        )
      }
      for (const flow of ["amount", "bill", "tables"]) {
        expect(html).toContain(`id="flow-${flow}"`)
      }
    }
  })

  // Filmed once per language (landing/0029): a sale's amounts and items go
  // together, and a film missing a step would leave an empty phone.
  test("plays every step of the ways of selling from the app's own screens", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const frames = saleWaysFrames(language)
      expect(Object.keys(frames)).toEqual([
        "amount-1",
        "amount-2",
        "amount-3",
        "bill-1",
        "bill-2",
        "bill-3",
        "tables-1",
        "tables-2",
        "tables-3",
        "tables-4",
      ])
      for (const [step, film] of Object.entries(frames)) {
        expect(film.length, step).toBeGreaterThan(0)
        expect(
          film.every(({ src }) => src !== ""),
          step
        ).toBe(true)
      }
      expect(frames["amount-3"]?.at(-1)?.shows).toBe("check")
      expect(frames["bill-3"]?.at(-1)?.shows).toBe("check")
      expect(frames["tables-4"]?.at(-1)?.shows).toBe("check")
    }
  })

  test("acts out the scan and the export on its home page, held until in view", () => {
    // What the app costs: the promises, then a picture per column.
    const cost = [
      "landing-promise-contract",
      "landing-options-paid",
      "landing-options-approved",
      "landing-options-shield",
    ] as const
    for (const [language, scenes] of [
      [
        "cs",
        ["landing-tap", "landing-scan-page", "landing-export-file", ...cost],
      ],
      [
        "en",
        ["landing-tap", "landing-scan-page", "landing-export-file", ...cost],
      ],
      ["sk", ["landing-tap", ...cost]],
    ] as const) {
      const body = renderLandingDocument(language).split("<body>")[1] ?? ""
      const drawn = body.split('class="landing-scene').slice(1)

      expect(drawn).toHaveLength(scenes.length)
      for (const [index, scene] of scenes.entries()) {
        expect(drawn[index]).toContain(scene)
      }
    }
  })

  test("sends visitors to the app on app.finito.fit", () => {
    const html = renderLandingDocument("sk")

    expect(html).toContain('href="https://app.finito.fit/onboarding?lang=sk"')
    expect(html).toContain(
      "https://github.com/finitoapp/finito/releases/latest/download/finito-release-signed.apk"
    )
    expect(html).toContain(
      'rel="apple-touch-icon" href="https://app.finito.fit/apple-touch-icon.png"'
    )
  })

  // Installing happens in the app on its own origin; the landing has no
  // manifest to install from.
  test("offers no install from the page", () => {
    const html = renderLandingDocument("en")

    expect(html).not.toContain('rel="manifest"')
  })

  test("leads a computer from every page's header to the download section", () => {
    for (const document of ["home", "eet", "help"] as const) {
      const header = renderLandingDocument("sk", document)
        .split("<body>")[1]
        ?.split("</header>")[0]
      expect(header, document).toContain('href="/sk#download"')
    }
  })

  test("offers Google Play first, then Zapstore, the APK, installing the web app and running it in the browser last", () => {
    const html = renderLandingDocument("en")
    const data: unknown = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">(.*?)<\/script>/su
      )?.[1] ?? "null"
    )

    expect(data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          "@type": "SoftwareApplication",
          installUrl:
            "https://play.google.com/store/apps/details?id=fit.finito.app",
        }),
      ])
    )
    // Every panel is prerendered, a computer's pieces in it, as the page is
    // before it knows the visitor's device (landing/0002).
    const download = html.split('id="download"')[1]?.split("</section>")[0]
    expect(
      [...(download ?? "").matchAll(/<a [^>]*href="([^"]+)"/gu)].map(
        (match) => match[1]
      )
    ).toEqual([
      "https://play.google.com/store/apps/details?id=fit.finito.app",
      "https://zapstore.dev/apps/fit.finito.app",
      "https://github.com/finitoapp/finito/releases/latest/download/finito-release-signed.apk",
      "https://app.finito.fit/install?lang=en",
      // The web app without installing, the last way.
      "https://app.finito.fit/onboarding?lang=en",
      // Getting started (landing/0021).
      "/en/zaciname",
    ])
    expect(landingSite.googlePlayUrl).toBe(
      "https://play.google.com/store/apps/details?id=fit.finito.app"
    )
    expect(landingSite.zapstoreUrl).toBe(
      "https://zapstore.dev/apps/fit.finito.app"
    )
  })

  // The help center explains card payments in a guide of its own, which
  // leads on to the terminal documentation Comgate certifies by
  // (landing/0020); only the footer links that documentation directly.
  test("leads to card payments through its own guide, the terminal documentation behind it", () => {
    const index = renderLandingDocument("cs", "help")
    const main = index.split("<footer")[0] ?? ""
    expect(main).toContain('href="/napoveda/platby-kartou"')
    expect(main).not.toContain('href="/terminal"')

    const guide = renderLandingDocument("en", "help/platby-kartou")
    expect(guide.split("<footer")[0]).toContain('href="/en/terminal"')
  })

  // Finito's help center (landing/0018): an index, and a document per guide
  // in every language, its date in the sitemap and in its structured data.
  // Both are in the document; CSS shows the page's own (landing/0023).
  test("shows a guide's and getting started's screens in the page's theme", () => {
    for (const document of ["help/transakce", "start"] as const) {
      const main = renderLandingDocument("cs", document).split("<main")[1]
      const shots = [...(main ?? "").matchAll(/<img[^>]*>/gu)].map(
        ([tag]) => tag
      )
      const dark = shots.filter((tag) => tag.includes("hidden dark:block"))
      const light = shots.filter((tag) => tag.includes("dark:hidden"))

      expect(dark.length, document).toBeGreaterThan(0)
      expect(light, document).toHaveLength(dark.length)
      // What keeps the hidden theme from being downloaded.
      expect(
        [...dark, ...light].every((tag) => tag.includes('loading="lazy"')),
        document
      ).toBe(true)
    }
  })

  test("serves its help center at finito.fit/napoveda, a page per guide", () => {
    expect(landingDocuments).toEqual(
      expect.arrayContaining([
        "help",
        ...helpSlugs.map((slug) => `help/${slug}`),
      ])
    )
    const index = renderLandingDocument("cs", "help")
    expect(index).toContain(
      '<link rel="canonical" href="https://finito.fit/napoveda"/>'
    )
    for (const slug of helpSlugs) {
      expect(index).toContain(`href="/napoveda/${slug}"`)
    }

    const html = renderLandingDocument("sk", "help/zaloha-uctu")
    const body = html.split("<body>")[1] ?? ""
    const data: unknown = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">(.*?)<\/script>/su
      )?.[1] ?? "null"
    )
    const title = helpGuides["zaloha-uctu"].content.sk.title

    expect(html).toContain(
      '<link rel="canonical" href="https://finito.fit/sk/napoveda/zaloha-uctu"/>'
    )
    expect(html).toContain(
      '<link rel="alternate" hrefLang="en" href="https://finito.fit/en/napoveda/zaloha-uctu"/>'
    )
    expect(html).toContain(`<title>${title}</title>`)
    expect(data).toEqual([
      expect.objectContaining({
        "@type": "BreadcrumbList",
        itemListElement: [
          expect.objectContaining({ item: "https://finito.fit/sk" }),
          expect.objectContaining({ item: "https://finito.fit/sk/napoveda" }),
          expect.objectContaining({
            name: title,
            item: "https://finito.fit/sk/napoveda/zaloha-uctu",
          }),
        ],
      }),
      expect.objectContaining({
        "@type": "Article",
        headline: title,
        inLanguage: "sk",
        dateModified: helpGuides["zaloha-uctu"].updated,
      }),
    ])
    // The app's own labels, as the app shows them, and nothing left unfilled.
    expect(body).toContain("Obnovovacia fráza")
    expect(body).not.toMatch(/\{\w+\}|\*\*/u)
    expect(renderSitemap()).toContain(
      `<loc>https://finito.fit/en/napoveda/instalace</loc>\n    <lastmod>${helpGuides.instalace.updated}</lastmod>`
    )
  })

  // Getting started is one page of its own (landing/0021): its four
  // sections, the app's own labels, and the help center leading to it.
  test("serves getting started at finito.fit/zaciname, the help center leading to it", () => {
    const html = renderLandingDocument("cs", "start")
    const body = (html.split("<body>")[1] ?? "").replaceAll("<!-- -->", "")

    expect(landingDocuments).toContain("start")
    expect(html).toContain(
      '<link rel="canonical" href="https://finito.fit/zaciname"/>'
    )
    expect(html).toContain(
      '<link rel="alternate" hrefLang="en" href="https://finito.fit/en/zaciname"/>'
    )
    expect(html).toContain(
      `<title>${landingResources.cs["landing.start.meta.title"]}</title>`
    )
    for (const section of ["instalace", "podnik", "platba", "zaloha"]) {
      expect(body).toContain(`id="${section}"`)
    }
    // The app's own labels, as the app shows them, and nothing left unfilled.
    expect(body).toContain("Začít používat Finito")
    expect(body).toContain("Přijal jsem převod")
    expect(body).not.toMatch(/\{\w+\}|\*\*/u)
    expect(renderSitemap()).toContain(
      "<loc>https://finito.fit/sk/zaciname</loc>"
    )
    // The help center leads to it instead of a series of its own.
    const index = renderLandingDocument("en", "help")
    expect(index).toContain('href="/en/zaciname"')
    expect(index).not.toContain("prvni-platba")
    expect(helpSlugs).not.toContain("prvni-spusteni")
    expect(renderLandingDocument("cs", "help/instalace")).toContain(
      'href="/zaciname#podnik"'
    )
  })

  test("leads to its help center and getting started from every page's menu, the help center from the footer too, marked on a guide", () => {
    for (const document of landingDocuments) {
      const body = renderLandingDocument("en", document).split("<body>")[1]
      expect(body?.split("</header>")[0]).toContain('href="/en/napoveda"')
      expect(body?.split("</header>")[0]).toContain('href="/en/zaciname"')
      expect(body?.split("<footer")[1]).toContain('href="/en/napoveda"')
    }
    expect(renderLandingDocument("en", "help/vraceni-penez")).toContain(
      'href="/en/napoveda" aria-current="page"'
    )
  })

  // landing/0022: the whole of finito.fit is the landing, its app at
  // app.finito.fit, so every root address of a document is a route of
  // Next's router; a file under /landing and the app stay document loads.
  test("moves between its documents through the router, never to the app", () => {
    for (const language of landingLanguages) {
      for (const document of landingDocuments) {
        const html = renderLandingDocument(language, document)
        expect(html).not.toContain("speculationrules")
        expect(misroutedLinks(html)).toEqual([])
        expect(documentLinks(html).some((link) => link.router)).toBe(true)
      }
    }
    expect(landingRoute("/")).toBe("/")
    expect(landingRoute("/en/napoveda/doklady#postup")).toBe(
      "/en/napoveda/doklady#postup"
    )
    for (const href of [
      "/landing/pwa-icon.svg",
      "/napoveda/prvni-platba",
      "https://app.finito.fit/",
      "https://sites.finito.fit/",
    ]) {
      expect(landingRoute(href)).toBeUndefined()
    }
  })

  // landing/0024: help and getting started are Finito's alone.
  test("leads from its 404 page to the help center and getting started", () => {
    const html = renderToStaticMarkup(<GlobalNotFound />)

    for (const language of landingLanguages) {
      expect(html).toContain(
        landingResources[language]["landing.help.search.label"]
      )
      expect(html).toContain(`>${landingSite.paths.start?.[language]}</span>`)
    }
    expect(html).not.toMatch(/\bPayky\b|payky\.me/u)
    expect(misroutedLinks(html)).toEqual([])
  })
})
