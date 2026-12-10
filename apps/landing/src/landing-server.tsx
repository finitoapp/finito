import type { LandingSitePaths } from "@payky/web-shared/landing-redirect"
import type { ReactNode } from "react"
import { renderToStaticMarkup, renderToString } from "react-dom/server"
import { landingFontPreloads } from "@/core/landing-font-preloads.ts"
import {
  installsFromLanding,
  landingResources,
  landingSite,
} from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import {
  type HelpSlug,
  helpSlugs,
  isHelpSlug,
} from "@/features/help/help-guide.ts"
import {
  guidePathsUnder,
  helpGuides,
  helpIndexPaths,
} from "@/features/help/help-guides.ts"
import { HelpGuidePage, HelpIndexPage } from "@/features/help/help-pages.tsx"
import { LandingCertificatePage } from "@/features/landing/landing-certificate-page.tsx"
import {
  eetFaqItems,
  LandingEetPage,
} from "@/features/landing/landing-eet-page.tsx"
import {
  type FaqItem,
  faqItems,
  githubUrl,
  LandingPage,
} from "@/features/landing/landing-page.tsx"
import { LandingPrivacyPage } from "@/features/landing/landing-privacy-page.tsx"
import {
  LandingTechPage,
  techFaqItems,
} from "@/features/landing/landing-tech-page.tsx"
import {
  LandingTerminalPage,
  terminalFaqItems,
} from "@/features/landing/landing-terminal-page.tsx"
import { LandingStartPage } from "@/features/start/landing-start-page.tsx"
import type { Language, TranslationKey } from "@/i18n/resources.ts"

const { siteUrl } = landingSite

/**
 * The app's own origin, which serves its icons and manifest: payky.me for
 * Payky's landing, which lives there, app.finito.fit for Finito's.
 */
const appUrl = landingSite.appOrigin ?? siteUrl

export const landingLanguages = Object.keys(
  landingSite.paths.home
) as ReadonlyArray<Language>

/**
 * The prerendered landing documents: the home page, the EET 2.0 page, the
 * page on how the app works, the privacy policy, and the card terminal
 * documentation (landing/0015), the EET certificate handoff (eet/0016),
 * the help center's index (landing/0018) and getting started (landing/0021),
 * which only Finito's landing has.
 */
const allLandingDocuments = [
  "home",
  "eet",
  "tech",
  "privacy",
  "terminal",
  "certificate",
  "help",
  "start",
] as const satisfies ReadonlyArray<keyof LandingSitePaths>

type SiteDocument = (typeof allLandingDocuments)[number]

/** A help guide (landing/0018), a document of its own under the help center. */
type HelpGuideDocument = `help/${HelpSlug}`

export type LandingDocument = SiteDocument | HelpGuideDocument

/** The guide `document` is, if it is one. */
const guideOf = (document: LandingDocument): HelpSlug | undefined => {
  const slug = document.startsWith("help/") ? document.slice(5) : ""
  return isHelpSlug(slug) ? slug : undefined
}

/** The documents a brand's site has addresses for, a help center's guides too. */
export const siteDocuments = (
  paths: LandingSitePaths
): ReadonlyArray<LandingDocument> => [
  ...allLandingDocuments.filter((document) => paths[document] !== undefined),
  ...(paths.help === undefined
    ? []
    : helpSlugs.map((slug): HelpGuideDocument => `help/${slug}`)),
]

/** The documents this build prerenders. */
export const landingDocuments = siteDocuments(landingSite.paths)

/** The file each document is written to, which `vercel.json` serves. */
export const landingFileName = (
  document: LandingDocument,
  language: Language
): string =>
  document === "home"
    ? `landing-${language}.html`
    : `landing-${document.replace("/", "-")}-${language}.html`

/** `document`'s addresses on a site with `paths`, if it has the document. */
export const siteDocumentPaths = (
  paths: LandingSitePaths,
  document: LandingDocument
): Readonly<Record<Language, string>> | undefined => {
  const guide = guideOf(document)
  if (guide === undefined) return paths[document as SiteDocument]
  return paths.help === undefined
    ? undefined
    : guidePathsUnder(paths.help, guide)
}

const documentPaths = (
  document: LandingDocument
): Readonly<Record<Language, string>> => {
  const paths = siteDocumentPaths(landingSite.paths, document)
  if (paths === undefined) {
    throw new Error(`This landing has no ${document} document.`)
  }
  return paths
}

const documentMeta = {
  home: {
    title: "landing.meta.title",
    description: "landing.meta.description",
  },
  eet: {
    title: "landing.eet.meta.title",
    description: "landing.eet.meta.description",
  },
  tech: {
    title: "landing.tech.meta.title",
    description: "landing.tech.meta.description",
  },
  privacy: {
    title: "landing.privacy.meta.title",
    description: "landing.privacy.meta.description",
  },
  terminal: {
    title: "landing.terminal.meta.title",
    description: "landing.terminal.meta.description",
  },
  certificate: {
    title: "landing.certificate.meta.title",
    description: "landing.certificate.meta.description",
  },
  help: {
    title: "landing.help.meta.title",
    description: "landing.help.meta.description",
  },
  start: {
    title: "landing.start.meta.title",
    description: "landing.start.meta.description",
  },
} satisfies Record<
  SiteDocument,
  { readonly title: TranslationKey; readonly description: TranslationKey }
>

/** What search results show for `document`: a guide's own title and line. */
const documentTitleAndDescription = (
  document: LandingDocument,
  language: Language
): { readonly title: string; readonly description: string } => {
  const guide = guideOf(document)
  if (guide !== undefined) {
    const article = helpGuides[guide].content[language]
    return {
      title: fillLandingCopy(landingSite, language, article.title),
      description: fillLandingCopy(landingSite, language, article.description),
    }
  }
  const t = landingResources[language]
  const meta = documentMeta[document as SiteDocument]
  return { title: t[meta.title], description: t[meta.description] }
}

const pageUrl = (document: LandingDocument, language: Language) =>
  `${siteUrl}${documentPaths(document)[language]}`

const ogLocales = {
  cs: "cs_CZ",
  en: "en_US",
  sk: "sk_SK",
} satisfies Record<Language, string>

// Made from the Twitter header, which has no Slovak version yet.
const ogImages = {
  cs: "/landing/og-cs.png",
  en: "/landing/og-en.png",
  sk: "/landing/og-cs.png",
} satisfies Record<Language, string>

const faqStructuredData = (
  language: Language,
  items: ReadonlyArray<FaqItem>
) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: language,
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: landingResources[language][item.question],
    acceptedAnswer: {
      "@type": "Answer",
      text: landingResources[language][item.answer],
    },
  })),
})

/** The way from the home page to `document` in the help center (landing/0018). */
const helpBreadcrumbs = (language: Language, guide?: HelpSlug) => {
  const t = landingResources[language]
  const crumbs = [
    { name: t["landing.menu.home"], item: pageUrl("home", language) },
    {
      name: t["landing.help.title"],
      item: `${siteUrl}${helpIndexPaths()[language]}`,
    },
    ...(guide === undefined
      ? []
      : [
          {
            name: documentTitleAndDescription(`help/${guide}`, language).title,
            item: pageUrl(`help/${guide}`, language),
          },
        ]),
  ]
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      ...crumb,
    })),
  }
}

/**
 * A guide as an article with its date, which search results show; no
 * HowTo or FAQPage, which Google no longer shows for a site like this one.
 */
const helpGuideStructuredData = (guide: HelpSlug) => (language: Language) => {
  const { title, description } = documentTitleAndDescription(
    `help/${guide}`,
    language
  )
  return [
    helpBreadcrumbs(language, guide),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description,
      inLanguage: language,
      dateModified: helpGuides[guide].updated,
      mainEntityOfPage: pageUrl(`help/${guide}`, language),
      image: `${siteUrl}${ogImages[language]}`,
      publisher: {
        "@type": "Organization",
        name: landingResources[language]["app.name"],
        logo: `${appUrl}/pwa-icon-512.png`,
      },
    },
  ]
}

/**
 * Structured data for search results: who makes the app, the app with its
 * price and downloads, and the page's FAQ, whose answers the page shows too.
 * The EET page, the page on how the app works and the card terminal
 * documentation describe only their own FAQ; the privacy policy and the
 * certificate handoff have none, nor has getting started (landing/0021); the
 * help center its place on the site, and each guide its date (landing/0018).
 */
const siteStructuredData = {
  home: (language) => {
    const t = landingResources[language]
    return [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: t["app.name"],
        url: pageUrl("home", language),
        logo: `${appUrl}/pwa-icon-512.png`,
        sameAs: [githubUrl],
      },
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: t["app.name"],
        description: t["landing.meta.description"],
        url: pageUrl("home", language),
        image: `${siteUrl}${ogImages[language]}`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Android, Web",
        downloadUrl: landingSite.apkUrl,
        installUrl:
          landingSite.googlePlayUrl ?? landingSite.zapstoreUrl ?? undefined,
        inLanguage: language,
        offers: { "@type": "Offer", price: "0", priceCurrency: "CZK" },
      },
      faqStructuredData(language, faqItems),
    ]
  },
  eet: (language) => [faqStructuredData(language, eetFaqItems)],
  tech: (language) => [faqStructuredData(language, techFaqItems)],
  privacy: () => [],
  terminal: (language) => [faqStructuredData(language, terminalFaqItems)],
  certificate: () => [],
  help: (language) => [helpBreadcrumbs(language)],
  start: () => [],
} satisfies Record<SiteDocument, (language: Language) => ReadonlyArray<object>>

const structuredData = (
  document: LandingDocument,
  language: Language
): ReadonlyArray<object> => {
  const guide = guideOf(document)
  return guide === undefined
    ? siteStructuredData[document as SiteDocument](language)
    : helpGuideStructuredData(guide)(language)
}

// Inside a <script>, so nothing in the copy may close it.
const scriptJson = (data: ReadonlyArray<object>) =>
  JSON.stringify(data).replaceAll("<", "\\u003c")

/** What a crawler and a link preview read before any script runs. */
function LandingHead({
  document,
  language,
}: {
  readonly document: LandingDocument
  readonly language: Language
}) {
  const t = landingResources[language]
  const data = structuredData(document, language)
  const { title, description } = documentTitleAndDescription(document, language)

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {/* Before anything else, so the text is in Manrope by its first paint. */}
      {landingFontPreloads[language].map((href) => (
        <link
          key={href}
          rel="preload"
          href={href}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      ))}
      <link rel="canonical" href={pageUrl(document, language)} />
      {landingLanguages.map((alternate) => (
        <link
          key={alternate}
          rel="alternate"
          hrefLang={alternate}
          href={pageUrl(document, alternate)}
        />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={pageUrl(document, "cs")}
      />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={t["app.name"]} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={pageUrl(document, language)} />
      <meta property="og:locale" content={ogLocales[language]} />
      {landingLanguages
        .filter((alternate) => alternate !== language)
        .map((alternate) => (
          <meta
            key={alternate}
            property="og:locale:alternate"
            content={ogLocales[alternate]}
          />
        ))}
      <meta property="og:image" content={`${siteUrl}${ogImages[language]}`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={title} />
      <meta name="twitter:card" content="summary_large_image" />
      <link
        rel="apple-touch-icon"
        href={`${landingSite.appOrigin ?? ""}/apple-touch-icon.png`}
      />
      {/* The app's own manifest, so the browser can install it from its menu
          (landing/0016), where the landing shares its origin (landing/0013). */}
      {installsFromLanding ? (
        <link rel="manifest" href="/manifest.webmanifest" />
      ) : null}
      {data.length === 0 ? null : (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON built here, `<` escaped.
          dangerouslySetInnerHTML={{ __html: scriptJson(data) }}
        />
      )}
    </>
  )
}

const documentPages = {
  home: LandingPage,
  eet: LandingEetPage,
  tech: LandingTechPage,
  privacy: LandingPrivacyPage,
  terminal: LandingTerminalPage,
  certificate: LandingCertificatePage,
  help: HelpIndexPage,
  start: LandingStartPage,
} satisfies Record<
  SiteDocument,
  (props: { readonly language: Language }) => ReactNode
>

const documentPage = (document: LandingDocument, language: Language) => {
  const guide = guideOf(document)
  if (guide !== undefined) {
    return <HelpGuidePage language={language} slug={guide} />
  }
  const Page = documentPages[document as SiteDocument]
  return <Page language={language} />
}

/**
 * Fills the built `landing.html` with `document` in `language` (landing/0002,
 * landing/0006, landing/0008, landing/0014, landing/0015):
 * `scripts/prerender-landing.ts` writes one file per document of the brand
 * and language from it.
 */
export function renderLandingDocument(
  template: string,
  language: Language,
  document: LandingDocument = "home"
): string {
  return template
    .replace(/<html lang="[^"]*"/u, `<html lang="${language}"`)
    .replace(
      "<!--landing-head-->",
      renderToStaticMarkup(
        <LandingHead document={document} language={language} />
      )
    )
    .replace(
      "<!--landing-app-->",
      renderToString(documentPage(document, language))
    )
}

/**
 * Every landing document in every language with its alternates, under the
 * brand's own site (landing/0013), which the prerender writes to
 * `sitemap.xml`.
 */
export function renderSitemap(): string {
  const alternates = (document: LandingDocument) =>
    [
      ...landingLanguages.map(
        (language) =>
          `    <xhtml:link rel="alternate" hreflang="${language}" href="${pageUrl(document, language)}"/>`
      ),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(document, "cs")}"/>`,
    ].join("\n")
  // A guide says when it last changed (landing/0018).
  const lastmod = (document: LandingDocument) => {
    const guide = guideOf(document)
    return guide === undefined
      ? []
      : [`    <lastmod>${helpGuides[guide].updated}</lastmod>`]
  }
  const urls = landingDocuments.flatMap((document) =>
    landingLanguages.map((language) =>
      [
        "  <url>",
        `    <loc>${pageUrl(document, language)}</loc>`,
        ...lastmod(document),
        alternates(document),
        "  </url>",
      ].join("\n")
    )
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n")
}

/**
 * The landing's own `robots.txt`, which only a landing at its domain's root
 * serves; payky.me's comes from the web app.
 */
export const renderRobots = (): string =>
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
