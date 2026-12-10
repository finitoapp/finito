import { installPolyfills } from "@evolu/common/polyfills"
import {
  isLandingCertificatePath,
  isLandingEetPath,
  isLandingPrivacyPath,
  isLandingStartPath,
  isLandingTechPath,
  isLandingTerminalPath,
  landingHelpSlugFromPath,
  landingLanguageFromPath,
  readLandingRedirectEnvironment,
} from "@payky/web-shared/landing-redirect"
import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { landingAppEntryUrl, landingSite } from "@/core/landing-site.ts"
import { isHelpSlug } from "@/features/help/help-guide.ts"
import { HelpGuidePage, HelpIndexPage } from "@/features/help/help-pages.tsx"
import { LandingCertificatePage } from "@/features/landing/landing-certificate-page.tsx"
import { LandingEetPage } from "@/features/landing/landing-eet-page.tsx"
import { LandingPage } from "@/features/landing/landing-page.tsx"
import { LandingPrivacyPage } from "@/features/landing/landing-privacy-page.tsx"
import { LandingTechPage } from "@/features/landing/landing-tech-page.tsx"
import { LandingTerminalPage } from "@/features/landing/landing-terminal-page.tsx"
import { LandingStartPage } from "@/features/start/landing-start-page.tsx"
import type { Language } from "@/i18n/resources.ts"
import "@/index.css"

// The contact form's `await using` needs `Symbol.asyncDispose`.
installPolyfills()

const rootElement = document.getElementById("root")

if (rootElement === null) {
  throw new Error("Root element was not found.")
}

const language = landingLanguageFromPath(location.pathname, landingSite.paths)
// The help center's index, a guide by its slug, or neither (landing/0018).
const helpSlug = landingHelpSlugFromPath(location.pathname, landingSite.paths)
const Page =
  helpSlug === null
    ? HelpIndexPage
    : helpSlug !== undefined && isHelpSlug(helpSlug)
      ? ({ language }: { readonly language: Language }) => (
          <HelpGuidePage language={language} slug={helpSlug} />
        )
      : isLandingEetPath(location.pathname, landingSite.paths)
        ? LandingEetPage
        : isLandingTechPath(location.pathname, landingSite.paths)
          ? LandingTechPage
          : isLandingPrivacyPath(location.pathname, landingSite.paths)
            ? LandingPrivacyPage
            : isLandingTerminalPath(location.pathname, landingSite.paths)
              ? LandingTerminalPage
              : isLandingCertificatePath(location.pathname, landingSite.paths)
                ? LandingCertificatePage
                : isLandingStartPath(location.pathname, landingSite.paths)
                  ? LandingStartPage
                  : LandingPage
const page = (
  <StrictMode>
    <Page language={language} />
  </StrictMode>
)

// An app added to the home screen can start at the page it was added from
// rather than at the manifest's start URL, as iOS has done; installed, it
// belongs in the app, in this page's language (landing/0016).
if (readLandingRedirectEnvironment().installedPwa) {
  location.replace(landingAppEntryUrl(language))
} else if (rootElement.firstElementChild !== null) {
  // The build prerenders the page (landing/0002); the dev server serves the
  // template, whose root holds only the placeholder comment.
  hydrateRoot(rootElement, page)
} else {
  createRoot(rootElement).render(page)
}
