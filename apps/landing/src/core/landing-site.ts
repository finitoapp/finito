import {
  type Language,
  landingAppEntryPath,
} from "@payky/web-shared/landing-redirect"
import type { TranslationKey } from "../i18n/resources.ts"
import { appEnv } from "./app-env.ts"
import {
  type LandingSite,
  landingOrigin,
  landingSites,
} from "./landing-sites.ts"

const builtSite = landingSites[appEnv.PAYKY_LANDING_BRAND]

/**
 * The landing this build presents (`PAYKY_LANDING_BRAND`, landing/0013). A
 * landing apart from its app reaches the app `VITE_PAYKY_API_BASE_URL`
 * names, so the edge landing sends visitors to the edge app.
 */
export const landingSite: LandingSite = {
  ...builtSite,
  appOrigin:
    builtSite.appOrigin === null
      ? null
      : (appEnv.VITE_PAYKY_API_BASE_URL ?? builtSite.appOrigin),
}

export const landingPaths = landingSite.paths.home
export const landingEetPaths = landingSite.paths.eet
export const landingTechPaths = landingSite.paths.tech
export const landingPrivacyPaths = landingSite.paths.privacy
/** The card terminal documentation, Finito's only (landing/0015). */
export const landingTerminalPaths = landingSite.paths.terminal
/** The help center's index, Finito's only (landing/0018). */
export const landingHelpPaths = landingSite.paths.help
/** Getting started, Finito's only (landing/0021). */
export const landingStartPaths = landingSite.paths.start

/**
 * Where the landing's ways into the web app lead, in the page's language
 * (landing/0003): a path on Payky's shared origin, Finito's app elsewhere.
 */
export const landingAppEntryUrl = (language: Language): string =>
  landingSite.appOrigin === null
    ? landingAppEntryPath(language)
    : new URL(landingAppEntryPath(language), landingSite.appOrigin).href

/**
 * Whether the browser can install the app from the landing (landing/0032):
 * only where the landing shares the app's origin and so its manifest.
 */
export const installsFromLanding = landingSite.appOrigin === null

/**
 * The app's guide to installing the web app, in the page's language
 * (landing/0032). It runs on the app's origin, as a browser installs the page
 * it shows; `null` where the landing is that origin and the browser installs
 * from it.
 */
export const landingInstallUrl = (language: Language): string | null =>
  landingSite.appOrigin === null
    ? null
    : new URL(`/install?lang=${language}`, landingSite.appOrigin).href

/**
 * The one address for a QR code or a leaflet, which `vercel.json` redirects
 * by the device that opens it (landing/0032): Google Play on Android, the
 * install guide on an iPhone, the download section elsewhere. The edge
 * landing's leads to edge.
 */
export const landingInstallAddress = (language: Language): string =>
  `${landingOrigin(landingSite)}${language === "cs" ? "" : `/${language}`}/app`

/**
 * The origin of the app's API the contact form calls, `null` where it is the
 * origin the page is served from, which only the browser knows.
 */
export const apiBaseUrl: string | null =
  appEnv.VITE_PAYKY_API_BASE_URL ?? landingSite.appOrigin

/** The app's source, which the footer and the structured data name. */
export const githubUrl = "https://github.com/finitoapp/finito"

export type NativeWayInId = "googlePlay" | "zapstore" | "apk"

const nativeWayInSources: ReadonlyArray<{
  readonly id: NativeWayInId
  readonly label: TranslationKey
  /** `null` where the brand's app is not there. */
  readonly href: string | null
}> = [
  {
    id: "googlePlay",
    label: "landing.closing.get.googlePlay.label",
    href: landingSite.googlePlayUrl,
  },
  {
    id: "zapstore",
    label: "landing.closing.get.zapstore.label",
    href: landingSite.zapstoreUrl,
  },
  {
    id: "apk",
    label: "landing.closing.get.apk.label",
    href: landingSite.apkUrl,
  },
]

/**
 * Where the native app comes from, in order: the stores the brand's app is
 * listed in, then the newest APK (landing/0032). The first is the one an
 * Android visitor is sent to.
 */
export const nativeWayIns = nativeWayInSources.flatMap((source) =>
  source.href === null ? [] : [{ ...source, href: source.href }]
)
