import { Capacitor } from "@capacitor/core"
import { LanguageSchema } from "@payky/app-shared/i18n/language-schema"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
export type Language = "cs" | "en" | "sk"

// Presence alone is the marker, so there is no value to decode.
const appEnteredStorageKey = "payky.appEntered"
const landingLanguageStorageKey = "payky.landingLanguage"
const installLanguageStorageKey = "payky.installLanguage"

/**
 * The addresses of the landing documents, one per language: the home page
 * (landing/0002), the EET 2.0 page (landing/0006), the page on how the app
 * works (landing/0008), the privacy policy (landing/0014) and, on Finito's
 * landing only, the card terminal documentation (landing/0015), the page
 * that sends an EET certificate from a computer to the phone (eet/0016), the
 * help center's index, whose guides sit under it (landing/0018), and getting
 * started (landing/0021), Czech at the bare path.
 */
export interface LandingSitePaths {
  readonly home: Readonly<Record<Language, string>>
  readonly eet: Readonly<Record<Language, string>>
  readonly tech: Readonly<Record<Language, string>>
  readonly privacy: Readonly<Record<Language, string>>
  /** A landing without the document has no addresses for it. */
  readonly terminal?: Readonly<Record<Language, string>>
  readonly certificate?: Readonly<Record<Language, string>>
  readonly help?: Readonly<Record<Language, string>>
  readonly start?: Readonly<Record<Language, string>>
}

/**
 * The documents under `base`: `/landing` on payky.me, which the web app
 * proxies there, the domain's root on finito.fit (landing/0013). `terminal`
 * adds the card terminal documentation (landing/0015) and `certificate` the
 * EET certificate handoff at `/eet` (eet/0016), `help` the help center at
 * `/napoveda` (landing/0018) and `start` getting started at `/zaciname`
 * (landing/0021), which only Finito's landing has.
 */
export const createLandingSitePaths = (
  base: "/landing" | "",
  {
    terminal = false,
    certificate = false,
    help = false,
    start = false,
  }: {
    readonly terminal?: boolean
    readonly certificate?: boolean
    readonly help?: boolean
    readonly start?: boolean
  } = {}
): LandingSitePaths => ({
  home: { cs: base === "" ? "/" : base, en: `${base}/en`, sk: `${base}/sk` },
  eet: {
    cs: `${base}/eet-2-0`,
    en: `${base}/en/eet-2-0`,
    sk: `${base}/sk/eet-2-0`,
  },
  tech: {
    cs: `${base}/jak-to-funguje`,
    en: `${base}/en/jak-to-funguje`,
    sk: `${base}/sk/jak-to-funguje`,
  },
  privacy: {
    cs: `${base}/privacy`,
    en: `${base}/en/privacy`,
    sk: `${base}/sk/privacy`,
  },
  ...(terminal
    ? {
        terminal: {
          cs: `${base}/terminal`,
          en: `${base}/en/terminal`,
          sk: `${base}/sk/terminal`,
        },
      }
    : {}),
  ...(certificate
    ? {
        certificate: {
          cs: `${base}/eet`,
          en: `${base}/en/eet`,
          sk: `${base}/sk/eet`,
        },
      }
    : {}),
  ...(help
    ? {
        help: {
          cs: `${base}/napoveda`,
          en: `${base}/en/napoveda`,
          sk: `${base}/sk/napoveda`,
        },
      }
    : {}),
  ...(start
    ? {
        start: {
          cs: `${base}/zaciname`,
          en: `${base}/en/zaciname`,
          sk: `${base}/sk/zaciname`,
        },
      }
    : {}),
})

/** Payky's landing, where the web app sends a visitor (landing/0001). */
export const landingPaths = createLandingSitePaths("/landing").home

/** The landing's languages, all of which the apps speak (brand/0007). */
export const LandingLanguageSchema: z.ZodType<Language> =
  LanguageSchema.extract(["cs", "en", "sk"])

const LandingLanguageJson = jsonCodec(LandingLanguageSchema)

export interface LandingRedirectEnvironment {
  readonly nativePlatform: boolean
  readonly installedPwa: boolean
  readonly appEntered: boolean
}

/**
 * Whether a device with no account goes to the landing page rather than to
 * onboarding (landing/0001): only a browser tab that has never opened the
 * app does.
 */
export const shouldRedirectToLanding = ({
  nativePlatform,
  installedPwa,
  appEntered,
}: LandingRedirectEnvironment): boolean =>
  !nativePlatform && !installedPwa && !appEntered

export function readLandingRedirectEnvironment(): LandingRedirectEnvironment {
  return {
    nativePlatform: Capacitor.isNativePlatform(),
    installedPwa:
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari's home-screen apps report themselves only through this.
      ("standalone" in navigator && navigator.standalone === true),
    appEntered: readAppEntered(),
  }
}

function readAppEntered(): boolean {
  try {
    return localStorage.getItem(appEnteredStorageKey) !== null
  } catch {
    // Storage blocked: the visitor sees the landing page again, nothing worse.
    return false
  }
}

export function markAppEntered(): void {
  try {
    localStorage.setItem(appEnteredStorageKey, "1")
    // Onboarding has its language by now; a language picked there must not
    // be undone by the installed app's next start (landing/0016).
    localStorage.removeItem(installLanguageStorageKey)
  } catch {
    // Same as above.
  }
}

/**
 * The language picked on the landing page before, else Czech, whatever the
 * browser's language is (landing/0004).
 */
export function preferredLandingLanguage(): Language {
  try {
    const stored = localStorage.getItem(landingLanguageStorageKey)
    if (stored !== null) {
      const parsed = z.safeDecode(LandingLanguageJson, stored)
      if (parsed.success) return parsed.data
    }
  } catch {
    // Storage blocked: the default it is.
  }
  return "cs"
}

export function rememberLandingLanguage(language: Language): void {
  try {
    localStorage.setItem(
      landingLanguageStorageKey,
      z.encode(LandingLanguageJson, language)
    )
  } catch {
    // Storage blocked: the next redirect uses the default.
  }
}

/**
 * Kept when the app is installed from the landing page, whose start URL
 * cannot carry the page's language (landing/0016).
 */
export function rememberInstallLanguage(language: Language): void {
  try {
    localStorage.setItem(
      installLanguageStorageKey,
      z.encode(LandingLanguageJson, language)
    )
  } catch {
    // Storage blocked: the installed app starts in the browser's language.
  }
}

/** The language the app was installed in, until onboarding has opened. */
export function readInstallLanguage(): Language | undefined {
  try {
    const stored = localStorage.getItem(installLanguageStorageKey)
    if (stored === null) return undefined
    const parsed = z.safeDecode(LandingLanguageJson, stored)
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/** Where the landing page's ways into the web app lead (landing/0003). */
export const landingAppEntryPath = (language: Language): string =>
  `/onboarding?lang=${language}`

// A trailing slash goes, except from the root itself.
const normalizeLandingPath = (pathname: string) =>
  pathname.replace(/(?<=.)\/+$/u, "")

/**
 * The language of the landing page at `pathname`, Czech for the bare path. A
 * help guide's language is its help center's (landing/0018).
 */
export function landingLanguageFromPath(
  pathname: string,
  site: LandingSitePaths
): Language {
  const normalized = normalizeLandingPath(pathname)
  const match =
    [
      ...Object.entries(site.home),
      ...Object.entries(site.eet),
      ...Object.entries(site.tech),
      ...Object.entries(site.privacy),
      ...Object.entries(site.terminal ?? {}),
      ...Object.entries(site.certificate ?? {}),
      ...Object.entries(site.help ?? {}),
      ...Object.entries(site.start ?? {}),
    ].find(([, path]) => path === normalized) ??
    Object.entries(site.help ?? {}).find(([, path]) =>
      normalized.startsWith(`${path}/`)
    )
  return LandingLanguageSchema.catch("cs").parse(match?.[0])
}

/**
 * Where `pathname` is in the help center (landing/0018): `null` for its
 * index, the slug after it for a guide, `undefined` outside it, which a
 * landing without one always is.
 */
export function landingHelpSlugFromPath(
  pathname: string,
  site: LandingSitePaths
): string | null | undefined {
  const normalized = normalizeLandingPath(pathname)
  for (const path of Object.values<string>(site.help ?? {})) {
    if (normalized === path) return null
    if (normalized.startsWith(`${path}/`)) {
      return normalized.slice(path.length + 1)
    }
  }
  return undefined
}

/** Whether `pathname` is the EET 2.0 page in one of its languages. */
export const isLandingEetPath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  Object.values<string>(site.eet).includes(normalizeLandingPath(pathname))

/** Whether `pathname` is the page on how the app works in one of its languages. */
export const isLandingTechPath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  Object.values<string>(site.tech).includes(normalizeLandingPath(pathname))

/** Whether `pathname` is the privacy policy in one of its languages. */
export const isLandingPrivacyPath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  Object.values<string>(site.privacy).includes(normalizeLandingPath(pathname))

/**
 * Whether `pathname` is the card terminal documentation in one of its
 * languages, which a landing without it never is (landing/0015).
 */
export const isLandingTerminalPath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  site.terminal !== undefined &&
  Object.values<string>(site.terminal).includes(normalizeLandingPath(pathname))

/**
 * Whether `pathname` is the page that sends an EET certificate to the phone
 * in one of its languages, which a landing without it never is (eet/0016).
 */
export const isLandingCertificatePath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  site.certificate !== undefined &&
  Object.values<string>(site.certificate).includes(
    normalizeLandingPath(pathname)
  )

/**
 * Whether `pathname` is getting started in one of its languages, which a
 * landing without it never is (landing/0021).
 */
export const isLandingStartPath = (
  pathname: string,
  site: LandingSitePaths
): boolean =>
  site.start !== undefined &&
  Object.values<string>(site.start).includes(normalizeLandingPath(pathname))
