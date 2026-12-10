import "@/index.css"
import "@/features/landing/landing.css"
import type { Viewport } from "next"
import type { ReactNode } from "react"
import { preload } from "react-dom"
import { landingFontPreloads } from "@/core/landing-font-preloads.ts"
import { landingAppEntryUrl, landingPaths } from "@/core/landing-site.ts"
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

/**
 * A link to another landing document is a plain document load; a Chromium
 * browser prerenders it once the visitor shows intent (a mouse resting on it,
 * a press), so the move shows a page it has had time to load at once
 * (landing/0022). Only the landing's own addresses: Payky's share the origin
 * with the app, under `/landing`; Finito's are the whole origin. Never a link
 * that leaves the tab, downloads, only moves within the page, or is the page
 * itself.
 */
const speculationRules = {
  prerender: [
    {
      where: {
        and: [
          {
            href_matches: [
              landingPaths.cs,
              `${landingPaths.cs.replace(/\/$/u, "")}/*`,
            ],
          },
          {
            not: {
              selector_matches:
                "[target], [download], [rel~=nofollow], [rel~=external], [href^='#'], [aria-current=page]",
            },
          },
        ],
      },
      eagerness: "moderate",
    },
  ],
}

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
    // The theme script sets `dark` on it before React hydrates.
    <html lang={language} suppressHydrationWarning>
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script with a JSON-encoded URL.
          dangerouslySetInnerHTML={{ __html: installedAppRedirect(language) }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script.
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <script
          type="speculationrules"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: constant JSON.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(speculationRules) }}
        />
        <noscript
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant style.
          dangerouslySetInnerHTML={{ __html: noScriptStyle }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
