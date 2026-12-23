import type { ReactNode } from "react"
import { landingT } from "@/core/landing-copy.ts"
import type { LandingDocument } from "@/core/landing-documents.ts"
import { structuredData } from "@/core/landing-head.ts"
import {
  githubUrl,
  landingHelpPaths,
  landingPaths,
  landingPrivacyPaths,
  landingTechPaths,
  landingTerminalPaths,
} from "@/core/landing-site.ts"
import { HashScroll } from "@/features/landing/landing-effects.tsx"
import { LandingHeader } from "@/features/landing/landing-header.tsx"
import { LandingLink } from "@/features/landing/landing-link.tsx"
import type { Language } from "@/i18n/resources.ts"
import { cn } from "@/lib/utils.ts"

const signalGroupUrl =
  "https://signal.group/#CjQKIG6htHfJxD15ue8bEu0uiIM9HZux-Na1TfwTFOv8iepLEhAM0yHv8qkvPC5FC9JhuTEs"

function FooterLink({
  href,
  children,
}: {
  readonly href: string
  readonly children: string
}) {
  return (
    <LandingLink
      className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      href={href}
    >
      {children}
    </LandingLink>
  )
}

function Footer({ language }: { readonly language: Language }) {
  const t = landingT(language)
  return (
    <footer className="bg-muted/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center lg:px-8 in-[.landing-wide]:max-w-7xl">
        <div className="inline-flex items-center gap-2 text-base font-bold tracking-tight">
          <img src="/landing/pwa-icon.svg" alt="" className="size-6 shrink-0" />
          <span>{t("app.name")}</span>
        </div>
        <span className="text-sm text-muted-foreground">
          {t("landing.footer.description")}
        </span>
        <div className="flex flex-wrap gap-5 md:ml-auto">
          {/* Finito's landing alone has a help center (landing/0018). */}
          {landingHelpPaths === undefined ? null : (
            <FooterLink href={landingHelpPaths[language]}>
              {t("landing.menu.help")}
            </FooterLink>
          )}
          <FooterLink href={landingTechPaths[language]}>
            {t("landing.footer.tech")}
          </FooterLink>
          {/* Finito's landing alone documents the card terminal (landing/0015). */}
          {landingTerminalPaths === undefined ? null : (
            <FooterLink href={landingTerminalPaths[language]}>
              {t("landing.footer.terminal")}
            </FooterLink>
          )}
          <FooterLink href={githubUrl}>{t("landing.footer.github")}</FooterLink>
          <FooterLink href={landingPrivacyPaths[language]}>
            {t("landing.footer.privacy")}
          </FooterLink>
          <FooterLink href={signalGroupUrl}>
            {t("landing.footer.signal")}
          </FooterLink>
          <FooterLink href={landingPaths[language]}>
            {t("landing.footer.website")}
          </FooterLink>
        </div>
      </div>
    </footer>
  )
}

/**
 * What every landing document shares: the header, the footer and its
 * structured data, which a crawler reads without running a script
 * (landing/0002). The language is the address's (landing/0004).
 */
export function LandingShell({
  document,
  language,
  wide = false,
  children,
}: {
  /** None on the 404 page (landing/0024). */
  readonly document?: LandingDocument
  readonly language: Language
  /** Widens the header and footer to a three-column page (the help guides). */
  readonly wide?: boolean
  readonly children: ReactNode
}) {
  const data = document === undefined ? [] : structuredData(document, language)
  return (
    <div
      className={cn(
        "landing min-h-svh bg-background text-foreground",
        wide && "landing-wide"
      )}
    >
      <HashScroll />
      <LandingHeader document={document} language={language} />
      <main>{children}</main>
      <Footer language={language} />
      {data.length === 0 ? null : (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: our own JSON, `<` escaped
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
          }}
        />
      )}
    </div>
  )
}
