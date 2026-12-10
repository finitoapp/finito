import type { Metadata } from "next"
import type { ComponentType } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  guideOf,
  type LandingDocument,
  type SiteDocument,
} from "@/core/landing-documents.ts"
import { documentMetadata } from "@/core/landing-head.ts"
import { HelpGuidePage, HelpIndexPage } from "@/features/help/help-pages.tsx"
import { LandingCertificatePage } from "@/features/landing/landing-certificate-page.tsx"
import { LandingEetPage } from "@/features/landing/landing-eet-page.tsx"
import { LandingPage } from "@/features/landing/landing-page.tsx"
import { LandingPrivacyPage } from "@/features/landing/landing-privacy-page.tsx"
import { LandingRootLayout } from "@/features/landing/landing-root-layout.tsx"
import { LandingTechPage } from "@/features/landing/landing-tech-page.tsx"
import { LandingTerminalPage } from "@/features/landing/landing-terminal-page.tsx"
import { LandingStartPage } from "@/features/start/landing-start-page.tsx"
import type { Language } from "@/i18n/resources.ts"

/** The page each route renders, as `src/app` maps them. */
const pages = {
  home: LandingPage,
  eet: LandingEetPage,
  tech: LandingTechPage,
  privacy: LandingPrivacyPage,
  terminal: LandingTerminalPage,
  certificate: LandingCertificatePage,
  help: HelpIndexPage,
  start: LandingStartPage,
} satisfies Record<SiteDocument, ComponentType<{ readonly language: Language }>>

const text = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined

/**
 * The head tags Next writes for `metadata`, those the tests read: the same
 * data in React's markup, which Next renders it through.
 */
function MetadataTags({ metadata }: { readonly metadata: Metadata }) {
  const languages = Object.entries(metadata.alternates?.languages ?? {})
  const openGraph = (metadata.openGraph ?? {}) as Readonly<
    Record<string, unknown>
  >
  const images = (openGraph.images ?? []) as ReadonlyArray<{
    readonly url: string
  }>
  const icons = (metadata.icons ?? {}) as {
    readonly icon?: { readonly url: string; readonly type?: string }
    readonly apple?: string
  }
  return (
    <>
      <title>{text(metadata.title)}</title>
      <meta name="description" content={metadata.description ?? undefined} />
      <link rel="canonical" href={text(metadata.alternates?.canonical)} />
      {languages.map(([language, href]) => (
        <link
          key={language}
          rel="alternate"
          hrefLang={language}
          href={text(href)}
        />
      ))}
      <meta property="og:title" content={text(openGraph.title)} />
      <meta property="og:url" content={text(openGraph.url)} />
      {images.map((image) => (
        <meta key={image.url} property="og:image" content={image.url} />
      ))}
      <link rel="icon" href={icons.icon?.url} type={icons.icon?.type} />
      <link rel="apple-touch-icon" href={icons.apple} />
      {metadata.manifest === undefined || metadata.manifest === null ? null : (
        <link rel="manifest" href={text(metadata.manifest)} />
      )}
    </>
  )
}

/**
 * `document` in `language` as its route prerenders it: the root layout, the
 * head Next writes from its metadata, and the page.
 */
export function renderLandingDocument(
  language: Language,
  document: LandingDocument = "home"
): string {
  const guide = guideOf(document)
  const page =
    guide === undefined ? (
      (() => {
        const Page = pages[document as SiteDocument]
        return <Page language={language} />
      })()
    ) : (
      <HelpGuidePage language={language} slug={guide} />
    )
  return `<!doctype html>${renderToStaticMarkup(
    <LandingRootLayout language={language}>
      <MetadataTags metadata={documentMetadata(document, language)} />
      {page}
    </LandingRootLayout>
  )}`
}

/**
 * Whether a document's speculation rules (`html`, served at `pageUrl`)
 * prerender a link to `href` on intent, by the addresses they match: the
 * rule's URL patterns resolve against the page, as the browser's do.
 */
export function prerendersOnIntent(
  html: string,
  pageUrl: string,
  href: string
): boolean {
  const json = /<script type="speculationrules">(.*?)<\/script>/u.exec(html)
  const rules = JSON.parse(json?.[1] ?? "{}") as {
    readonly prerender?: ReadonlyArray<{
      readonly eagerness: string
      readonly where: {
        readonly and: readonly [
          { readonly href_matches: ReadonlyArray<string> },
        ]
      }
    }>
  }
  return (rules.prerender ?? []).some(
    (rule) =>
      rule.eagerness === "moderate" &&
      rule.where.and[0].href_matches.some((pattern) =>
        new URLPattern(pattern, pageUrl).test(new URL(href, pageUrl))
      )
  )
}
