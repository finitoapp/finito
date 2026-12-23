import type { Metadata } from "next"
import { landingResources } from "@/core/landing-copy.ts"
import {
  documentPaths,
  guideOf,
  type LandingDocument,
  landingDocuments,
  landingLanguages,
  pageUrl,
  type SiteDocument,
} from "@/core/landing-documents.ts"
import {
  githubUrl,
  installsFromLanding,
  landingSite,
} from "@/core/landing-site.ts"
import { fillLandingCopy } from "@/core/landing-sites.ts"
import type { HelpSlug } from "@/features/help/help-guide.ts"
import { helpGuides } from "@/features/help/help-guides.ts"
import {
  eetFaqItems,
  type FaqItem,
  homeFaqItems,
  techFaqItems,
  terminalFaqItems,
} from "@/features/landing/landing-faqs.ts"
import type { Language, TranslationKey } from "@/i18n/resources.ts"

const { siteUrl } = landingSite

/**
 * The app's own origin, which serves its icons and manifest: payky.me for
 * Payky's landing, which lives there, app.finito.fit for Finito's.
 */
const appUrl = landingSite.appOrigin ?? siteUrl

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
export const documentTitleAndDescription = (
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

/** The app's icon, on every page. */
export const landingIcons = {
  icon: { url: "/landing/pwa-icon.svg", type: "image/svg+xml" },
  apple: `${landingSite.appOrigin ?? ""}/apple-touch-icon.png`,
} satisfies Metadata["icons"]

/**
 * What a crawler and a link preview read before any script runs
 * (landing/0002): the title and description, the canonical address and its
 * languages with Czech as `x-default` (landing/0004), the share card, the
 * app's icon and, where the landing shares its origin, its manifest
 * (landing/0016).
 */
export function documentMetadata(
  document: LandingDocument,
  language: Language
): Metadata {
  const { title, description } = documentTitleAndDescription(document, language)
  const paths = documentPaths(document)
  return {
    title,
    description,
    alternates: {
      canonical: pageUrl(document, language),
      languages: {
        ...Object.fromEntries(
          landingLanguages.map((alternate) => [
            alternate,
            `${siteUrl}${paths[alternate]}`,
          ])
        ),
        "x-default": `${siteUrl}${paths.cs}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: landingResources[language]["app.name"],
      title,
      description,
      url: pageUrl(document, language),
      locale: ogLocales[language],
      alternateLocale: landingLanguages
        .filter((alternate) => alternate !== language)
        .map((alternate) => ogLocales[alternate]),
      images: [
        {
          url: `${siteUrl}${ogImages[language]}`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
    icons: landingIcons,
    // The app's own manifest, so the browser can install it from its menu
    // (landing/0016), where the landing shares its origin (landing/0013).
    ...(installsFromLanding ? { manifest: "/manifest.webmanifest" } : {}),
  }
}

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
    { name: t["landing.help.title"], item: pageUrl("help", language) },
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
const helpGuideStructuredData = (guide: HelpSlug, language: Language) => {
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
      faqStructuredData(language, homeFaqItems),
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

/** `document`'s structured data in `language`, which its shell writes. */
export const structuredData = (
  document: LandingDocument,
  language: Language
): ReadonlyArray<object> => {
  const guide = guideOf(document)
  return guide === undefined
    ? siteStructuredData[document as SiteDocument](language)
    : helpGuideStructuredData(guide, language)
}

/**
 * Every landing document in every language with its alternates, under the
 * brand's own site (landing/0013), served as `sitemap.xml`.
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
