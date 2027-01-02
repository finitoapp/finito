import { readFileSync } from "node:fs"
import { applyBrandName } from "@payky/app-shared/brand"
import { enSettings } from "@payky/app-shared/i18n/en/settings"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"
import GlobalNotFound from "@/app/global-not-found.tsx"
import { landingResources as resources } from "@/core/landing-copy.ts"
import { landingDocuments, landingLanguages } from "@/core/landing-documents.ts"
import { renderSitemap } from "@/core/landing-head.ts"
import { landingSite } from "@/core/landing-site.ts"
import { transparencyProof } from "@/features/landing/landing-tech-page.tsx"
import {
  misroutedLinks,
  renderLandingDocument,
} from "@/testing/landing-document.tsx"
import landingConfig from "../next.config.ts"
import { scripts } from "../package.json"

describe("renderLandingDocument", () => {
  test.each([
    ["cs", "https://payky.me/landing"],
    ["en", "https://payky.me/landing/en"],
    ["sk", "https://payky.me/landing/sk"],
  ] as const)(
    "prerenders the page in %s at its own address",
    (language, url) => {
      const document = renderLandingDocument(language)

      expect(document).toContain(`<html lang="${language}"`)
      expect(document).toContain(`<link rel="canonical" href="${url}"/>`)
      expect(document).toContain(resources[language]["landing.faq.title"])
      expect(document).not.toContain("<!--landing-app-->")
    }
  )

  test("preloads the Manrope faces its language's text needs", () => {
    const preloads = (language: "cs" | "en" | "sk") =>
      [
        ...renderLandingDocument(language).matchAll(
          /<link rel="preload" href="([^"]+)" as="font"[^>]* type="font\/woff2"\/>/gu
        ),
      ].map((match) => match[1])

    for (const language of ["cs", "en", "sk"] as const) {
      expect(
        preloads(language).filter((href) => href?.includes("manrope-latin-"))
      ).toHaveLength(language === "en" ? 3 : 6)
    }
    expect(
      preloads("en").some((href) => href?.includes("manrope-latin-ext-"))
    ).toBe(false)
  })

  test("links every language's page to the others", () => {
    const document = renderLandingDocument("cs")

    expect(document).toContain(
      `<link rel="alternate" hrefLang="en" href="https://payky.me/landing/en"/>`
    )
    expect(document).toContain(
      `<link rel="alternate" hrefLang="sk" href="https://payky.me/landing/sk"/>`
    )
    expect(document).toContain(
      `<link rel="alternate" hrefLang="x-default" href="https://payky.me/landing"/>`
    )
  })

  test("describes the app and the page's FAQ for search results", () => {
    const document = renderLandingDocument("sk")
    const json = document.match(
      /<script type="application\/ld\+json">(.*?)<\/script>/su
    )?.[1]
    const data: unknown = JSON.parse(json ?? "null")

    expect(data).toEqual([
      expect.objectContaining({
        "@type": "Organization",
        sameAs: ["https://github.com/finitoapp/finito"],
      }),
      expect.objectContaining({
        "@type": "SoftwareApplication",
        offers: expect.objectContaining({ price: "0" }),
      }),
      expect.objectContaining({
        "@type": "FAQPage",
        mainEntity: expect.arrayContaining([
          expect.objectContaining({
            name: resources.sk["landing.faq.money.question"],
          }),
        ]),
      }),
    ])
    expect(document).toContain(
      `<meta property="og:image" content="https://payky.me/landing/og-cs.png"/>`
    )
  })

  test("shows the FAQ answers its structured data names", () => {
    const document = renderLandingDocument("cs")
    const body = document.slice(document.indexOf("<body>"))

    expect(body).toContain(resources.cs["landing.faq.money.answer"])
  })

  test("titles each page for search results with its own copy", () => {
    const document = renderLandingDocument("cs")

    expect(document).toContain(
      `<title>${resources.cs["landing.meta.title"]}</title>`
    )
    expect(document).toContain(
      `<meta name="description" content="${resources.cs["landing.meta.description"]}"/>`
    )
  })

  // Prerendered as a page away from Android sees it: the web app is the main
  // way in, and the download section, before the FAQ, lists every way.
  test("offers every way in before the FAQ, opening the web app first", () => {
    const document = renderLandingDocument("en")
    const download = document.split('id="download"')[1]?.split("</section>")[0]
    const links = [
      ...(download ?? "").matchAll(/<a [^>]*href="([^"]+)"/gu),
    ].map((match) => match[1])

    expect(document.indexOf('id="download"')).toBeLessThan(
      document.indexOf(resources.en["landing.faq.title"])
    )
    expect(download).toContain(resources.en["landing.closing.get.title"])
    expect(links).toEqual([
      "/onboarding?lang=en",
      "https://zapstore.dev/apps/me.payky",
      "https://github.com/finitoapp/finito/releases/download/v26.12.0/app-release-signed.apk",
    ])
    expect(document).toContain(resources.en["landing.cta.moreOptions"])
  })

  test.each([
    ["cs", "https://payky.me/landing/eet-2-0"],
    ["en", "https://payky.me/landing/en/eet-2-0"],
    ["sk", "https://payky.me/landing/sk/eet-2-0"],
  ] as const)(
    "prerenders the EET page in %s at its own address",
    (language, url) => {
      const document = renderLandingDocument(language, "eet")

      expect(document).toContain(`<html lang="${language}"`)
      expect(document).toContain(`<link rel="canonical" href="${url}"/>`)
      expect(document).toContain(
        `<title>${resources[language]["landing.eet.meta.title"]}</title>`
      )
      expect(document).toContain(resources[language]["landing.eet.hero.title"])
    }
  )

  test("links the EET page's languages to each other", () => {
    const document = renderLandingDocument("cs", "eet")

    expect(document).toContain(
      `<link rel="alternate" hrefLang="en" href="https://payky.me/landing/en/eet-2-0"/>`
    )
    expect(document).toContain(
      `<link rel="alternate" hrefLang="x-default" href="https://payky.me/landing/eet-2-0"/>`
    )
  })

  test("describes the EET page's FAQ for search results and shows its answers", () => {
    const document = renderLandingDocument("cs", "eet")
    const json = document.match(
      /<script type="application\/ld\+json">(.*?)<\/script>/su
    )?.[1]
    const data: unknown = JSON.parse(json ?? "null")

    expect(data).toEqual([
      expect.objectContaining({
        "@type": "FAQPage",
        mainEntity: expect.arrayContaining([
          expect.objectContaining({
            name: resources.cs["landing.eet.faq.offline.question"],
          }),
        ]),
      }),
    ])
    expect(document.slice(document.indexOf("<body>"))).toContain(
      resources.cs["landing.eet.faq.offline.answer"]
    )
  })

  test("names where the EET page's facts come from", () => {
    const body = renderLandingDocument("cs", "eet").split("<body>")[1]

    expect(body).toContain(resources.cs["landing.eet.source"])
    expect(body).toContain(
      `href="https://eet.gov.cz/cs/o-eet/dokumenty-k-eet-2-0"`
    )
  })

  test("names the EET page's deadline, its pilot month and the fine after it", () => {
    for (const language of ["cs", "en", "sk"] as const) {
      const copy = resources[language]
      const body = renderLandingDocument(language, "eet")
        .split("<body>")[1]
        ?.replaceAll("&#x27;", "'")

      for (const key of [
        "landing.eet.timeline.off.date",
        "landing.eet.timeline.pilot.body",
        "landing.eet.timeline.standard.body",
        "landing.eet.faq.fine.answer",
      ] as const) {
        expect(body).toContain(copy[key])
      }
    }
  })

  test("leads from the home page to the EET page", () => {
    const body = renderLandingDocument("en").split("<body>")[1]

    expect(body).toContain(`href="/landing/en/eet-2-0"`)
  })

  test.each([
    ["cs", "https://payky.me/landing/jak-to-funguje"],
    ["en", "https://payky.me/landing/en/jak-to-funguje"],
    ["sk", "https://payky.me/landing/sk/jak-to-funguje"],
  ] as const)(
    "prerenders the page on how Payky works in %s at its own address",
    (language, url) => {
      const document = renderLandingDocument(language, "tech")
      // React writes an apostrophe in the copy as an entity.
      const html = (text: string) => text.replaceAll("'", "&#x27;")

      expect(document).toContain(`<link rel="canonical" href="${url}"/>`)
      expect(document).toContain(
        `<title>${html(resources[language]["landing.tech.meta.title"])}</title>`
      )
      expect(document).toContain(
        html(resources[language]["landing.tech.hero.title"])
      )
    }
  )

  test("links the languages of the page on how Payky works to each other", () => {
    const document = renderLandingDocument("cs", "tech")

    expect(document).toContain(
      `<link rel="alternate" hrefLang="en" href="https://payky.me/landing/en/jak-to-funguje"/>`
    )
    expect(document).toContain(
      `<link rel="alternate" hrefLang="x-default" href="https://payky.me/landing/jak-to-funguje"/>`
    )
  })

  test("describes the FAQ of the page on how Payky works for search results and shows its answers", () => {
    const document = renderLandingDocument("cs", "tech")

    expect(document).toContain(
      JSON.stringify(resources.cs["landing.tech.faq.signup.question"])
    )
    expect(document.split("<body>")[1]).toContain(
      resources.cs["landing.tech.faq.signup.answer"]
    )
  })

  test("lists every service the app talks to on the page on how Payky works", () => {
    const body = renderLandingDocument("en", "tech").split("<body>")[1]

    for (const key of [
      "landing.tech.services.relay.name",
      "landing.tech.services.ai.name",
      "landing.tech.services.linky.name",
      "landing.tech.services.bank.name",
      "landing.tech.services.sentry.name",
      "landing.tech.services.cashuMints.name",
      "landing.tech.services.linkyWallet.name",
    ] as const) {
      expect(body).toContain(resources.en[key])
    }
    expect(body).toContain(`href="https://github.com/finitoapp/finito"`)
  })

  test("follows a claim of the page on how Payky works to the decision and the test that hold it", () => {
    const body = renderLandingDocument("en", "tech").split("<body>")[1]
    const enforcedBy = readFileSync(
      new URL(`../../../${transparencyProof.decision}`, import.meta.url),
      "utf8"
    ).split("## Enforced by")[1]

    expect(enforcedBy).toContain(
      `${transparencyProof.test} > ${transparencyProof.testName}`
    )
    expect(body).toContain(
      `href="https://github.com/finitoapp/finito/blob/main/${transparencyProof.decision}"`
    )
    expect(body).toContain(
      `href="https://github.com/finitoapp/finito/blob/main/${transparencyProof.test}"`
    )
  })

  test("ends only the home page with installing and contact, and leads to the contact form from the menu", () => {
    const home = renderLandingDocument("en").split("<body>")[1]
    expect(home).toContain(`id="contact"`)

    for (const document of ["eet", "tech"] as const) {
      const body = renderLandingDocument("en", document).split("<body>")[1]
      expect(body).not.toContain(`id="get-started"`)
      expect(body).toContain(`href="/landing/en#contact"`)
    }
  })

  test("leads from the home page and the footer of every landing page to the page on how Payky works", () => {
    const link = `href="/landing/en/jak-to-funguje"`

    for (const document of ["home", "eet", "tech"] as const) {
      const body = renderLandingDocument("en", document).split("<body>")[1]
      const header = body?.split("</header>")[0]
      const footer = body?.split("<footer")[1]

      expect(header).not.toContain(link)
      expect(footer).toContain(link)
    }
  })

  test("offers a menu of the landing pages, marking the one shown", () => {
    const body = renderLandingDocument("sk", "eet").split("<body>")[1]

    expect(body).toContain(
      `href="/landing/sk" data-label="${resources.sk["landing.menu.home"]}"`
    )
    expect(body).toContain(`href="/landing/sk/eet-2-0" aria-current="page"`)
  })

  test.each([
    ["cs", "https://payky.me/landing/privacy"],
    ["en", "https://payky.me/landing/en/privacy"],
    ["sk", "https://payky.me/landing/sk/privacy"],
  ] as const)(
    "prerenders the privacy policy in %s at its own address",
    (language, url) => {
      const document = renderLandingDocument(language, "privacy")

      expect(document).toContain(`<link rel="canonical" href="${url}"/>`)
      expect(document).toContain(
        `<title>${resources[language]["landing.privacy.meta.title"]}</title>`
      )
      expect(document.split("<body>")[1]).toContain(
        resources[language]["settings.about.privacy.heading"]
      )
    }
  )

  test("prerenders the privacy policy the app shows, every line of it", () => {
    const body = renderLandingDocument("en", "privacy").split("<body>")[1]
    // React escapes the text it renders.
    const html = (text: string) =>
      text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("'", "&#x27;")
    const policy = applyBrandName(
      enSettings["settings.about.privacy.body"],
      landingSite.brand.names.en
    ).replaceAll("{websiteUrl}", landingSite.brand.websiteUrl)
    // The text's own title line gives way to the page's heading.
    const lines = policy
      .split("\n")
      .slice(1)
      .map((line) => line.replace(/^- /u, ""))
      .filter((line) => line !== "")

    expect(lines.length).toBeGreaterThan(10)
    for (const line of lines) {
      // An address in the line is a link of its own.
      expect(body?.replaceAll(/<[^>]*>/gu, "")).toContain(html(line))
    }
    expect(body).toContain(`<h2 class="text-xl font-bold tracking-tight">1. `)
    expect(body).not.toContain('type="application/ld+json"')
  })

  test("leads from the privacy policy to the contact form", () => {
    const body = renderLandingDocument("en", "privacy").split("<body>")[1]

    expect(body).toContain(`href="https://payky.me/landing/en#contact"`)
  })

  // Payky integrates neither the reversal, the refund nor the closure, so
  // its landing has no card terminal documentation (landing/0015).
  test("keeps the card terminal documentation to Finito's landing", () => {
    expect(landingDocuments).not.toContain("terminal")
    expect(renderSitemap()).not.toContain("terminal")
    for (const document of landingDocuments) {
      const body = renderLandingDocument("en", document).split("<body>")[1]
      expect(body).not.toContain("/terminal")
    }
  })

  // The help center's guides are written for Finito (landing/0018).
  test("keeps the help center to Finito's landing", () => {
    expect(landingDocuments).not.toContain("help")
    expect(renderSitemap()).not.toContain("napoveda")
    for (const document of landingDocuments) {
      const body = renderLandingDocument("en", document).split("<body>")[1]
      expect(body).not.toContain("napoveda")
    }
  })

  // The certificate handoff names Finito's EET setup (eet/0016).
  test("keeps the certificate handoff to Finito's landing", () => {
    expect(landingDocuments).not.toContain("certificate")
    expect(renderSitemap()).not.toContain("landing/eet<")
  })

  test("keeps card payments off Payky's home page", () => {
    const body = renderLandingDocument("cs").split("<body>")[1]

    expect(body).not.toContain(resources.cs["landing.options.card.title"])
    expect(body).not.toContain(resources.cs["landing.faq.card.question"])
    expect(body).toContain(resources.cs["landing.faq.terminal.question"])
  })

  test("keeps the app's price and add-ons off Payky's home page", () => {
    expect(renderLandingDocument("cs")).not.toContain('id="options"')
  })

  test("keeps receipts and the accountant's documents off Payky's home page", () => {
    const html = renderLandingDocument("cs")

    expect(html).not.toContain('id="receipts"')
    expect(html).not.toContain('id="accountant"')
  })

  test("leads from the footer of every landing page to the privacy policy", () => {
    const link = `href="/landing/en/privacy"`

    for (const document of ["home", "eet", "tech", "privacy"] as const) {
      const footer = renderLandingDocument("en", document)
        .split("<body>")[1]
        ?.split("<footer")[1]

      expect(footer).toContain(link)
    }
  })
})

// landing/0024: one file answers every unknown address, under `/en` too.
describe("the 404 page", () => {
  const html = renderToStaticMarkup(<GlobalNotFound />)

  test("is exported and kept by the build", () => {
    expect(landingConfig("phase-production-build").experimental).toEqual({
      globalNotFound: true,
    })
    expect(scripts.build).not.toContain("404")
  })

  test("holds every language, each with its own links", () => {
    for (const language of landingLanguages) {
      expect(html).toContain(
        `<div lang="${language}" class="landing-not-found">`
      )
      expect(html).toContain(resources[language]["landing.notFound.body"])
      expect(html).toContain(landingSite.paths.eet[language])
    }
    expect(misroutedLinks(html)).toEqual([])
  })

  test.each([
    ["/landing/cenik", "cs"],
    ["/landing/en/pricing", "en"],
    ["/en", "en"],
    ["/sk/cennik", "sk"],
    ["/enterprise", "cs"],
  ])("shows %s in %s before the first paint", (pathname, language) => {
    const [, script = ""] =
      /<script>([^<]*location\.pathname[^<]*)<\/script>/u.exec(html) ?? []
    const documentElement = { lang: "cs" }
    new Function("location", "document", script)(
      { pathname },
      { documentElement }
    )
    expect(documentElement.lang).toBe(language)
  })
})
