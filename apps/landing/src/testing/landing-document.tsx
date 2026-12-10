import type { Metadata } from "next"
import type { ComponentType } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  documentPaths,
  guideOf,
  type LandingDocument,
  landingDocuments,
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
 * The links of a rendered document: each `<a>`'s address and whether it
 * moves through Next's router (`src/testing/next-router.tsx`).
 */
export function documentLinks(
  html: string
): ReadonlyArray<{ readonly href: string; readonly router: boolean }> {
  return [...html.matchAll(/<a\s[^>]*>/gu)].flatMap(([tag]) => {
    const href = /\shref="([^"]*)"/u.exec(tag)?.[1]
    return href === undefined
      ? []
      : [
          {
            href: href.replaceAll("&amp;", "&"),
            router: tag.includes(' data-router-link=""'),
          },
        ]
  })
}

/**
 * The links of a rendered document that break landing/0022: one to a
 * landing document that is a document load, or one through the router to
 * anything else (the app, a file, another site, an anchor on the page).
 */
export function misroutedLinks(html: string): ReadonlyArray<string> {
  const addresses = new Set(
    landingDocuments.flatMap((document) =>
      Object.values(documentPaths(document))
    )
  )
  return documentLinks(html)
    .filter(
      (link) => link.router !== addresses.has(link.href.split(/[#?]/u)[0] ?? "")
    )
    .map((link) => `${link.router ? "router" : "document load"}: ${link.href}`)
}
