import "@/index.css"
import "@/features/landing/landing.css"
import type { Viewport } from "next"
import type { ReactNode } from "react"
import { preload } from "react-dom"
import { landingFontPreloads } from "@/core/landing-font-preloads.ts"
import { landingAppEntryUrl } from "@/core/landing-site.ts"
import { HistoryScroll } from "@/features/landing/landing-effects.tsx"
import type { Language } from "@/i18n/resources.ts"

export const landingViewport: Viewport = { themeColor: "#00C245" }

/**
 * An app added to the home screen can start at the page it was added from
 * rather than at the manifest's start URL, as iOS has done; installed, it
 * belongs in the app, in this page's language (landing/0016). Before the
 * page paints, so nothing of it shows.
 */
const installedAppRedirect = (language: Language) =>
  `if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)location.replace(${JSON.stringify(landingAppEntryUrl(language))})`

/**
 * The landing page's own theme (`use-landing-theme.ts`), applied before the
 * first paint so the prerendered page never flashes the wrong one.
 */
const themeScript = `(()=>{var t=null;try{t=localStorage.getItem("payky.landingTheme")}catch{}if(t==='"dark"'||(t!=='"light"'&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")})()`

/** Sections fade in on scroll only when a script can reveal them. */
const noScriptStyle = "<style>.landing-reveal{opacity:1;transform:none}</style>"

/**
 * The document every landing page of a language shares (landing/0002): its
 * `lang`, the scripts that run before the first paint, and the fonts its
 * text needs, preloaded so it is in Manrope by then.
 */
export function LandingRootLayout({
  language,
  children,
}: {
  readonly language: Language
  readonly children: ReactNode
}) {
  for (const href of landingFontPreloads[language]) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" })
  }
  return (
    // The theme script sets `dark` on it before React hydrates. The data
    // attribute tells Next's router that index.css scrolls smoothly, so it jumps
    // instead when a move scrolls a new page to its top, its hash or back.
    <html
      lang={language}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script with a JSON-encoded URL.
          dangerouslySetInnerHTML={{ __html: installedAppRedirect(language) }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script.
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <noscript
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant style.
          dangerouslySetInnerHTML={{ __html: noScriptStyle }}
        />
      </head>
      <body>
        {children}
        <HistoryScroll />
      </body>
    </html>
  )
}
