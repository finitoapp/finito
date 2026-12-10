import { paykyBrand } from "@payky/app-shared/brand"
import { afterEach, describe, expect, test, vi } from "vitest"

import {
  createLandingSitePaths,
  isLandingCertificatePath,
  isLandingEetPath,
  isLandingPrivacyPath,
  isLandingStartPath,
  isLandingTechPath,
  isLandingTerminalPath,
  LandingLanguageSchema,
  landingHelpSlugFromPath,
  landingLanguageFromPath,
  markAppEntered,
  preferredLandingLanguage,
  readInstallLanguage,
  rememberInstallLanguage,
  shouldRedirectToLanding,
} from "./landing-redirect.ts"
import { languageOptions } from "./language-options.ts"

const paykySite = createLandingSitePaths("/landing")
const finitoSite = createLandingSitePaths("", {
  terminal: true,
  certificate: true,
  help: true,
  start: true,
})

test("Payky and the landing offer Payky's languages", () => {
  expect(languageOptions.map(({ value }) => value)).toEqual(
    paykyBrand.languages
  )
  for (const language of paykyBrand.languages) {
    expect(LandingLanguageSchema.safeParse(language).success).toBe(true)
  }
  expect(LandingLanguageSchema.safeParse("vi").success).toBe(false)
})

describe("shouldRedirectToLanding", () => {
  test("sends a browser tab that never opened the app to the landing page", () => {
    expect(
      shouldRedirectToLanding({
        nativePlatform: false,
        installedPwa: false,
        appEntered: false,
      })
    ).toBe(true)
  })

  test.each([
    ["the native app", { nativePlatform: true }],
    ["an installed PWA", { installedPwa: true }],
    ["a browser that already opened the app", { appEntered: true }],
  ])("keeps %s out of the landing page", (_, overrides) => {
    expect(
      shouldRedirectToLanding({
        nativePlatform: false,
        installedPwa: false,
        appEntered: false,
        ...overrides,
      })
    ).toBe(false)
  })
})

describe("landingLanguageFromPath", () => {
  test.each([
    ["/landing", "cs"],
    ["/landing/", "cs"],
    ["/landing/en", "en"],
    ["/landing/sk/", "sk"],
    ["/landing/de", "cs"],
    ["/landing/eet-2-0", "cs"],
    ["/landing/en/eet-2-0", "en"],
    ["/landing/sk/eet-2-0/", "sk"],
    ["/landing/jak-to-funguje", "cs"],
    ["/landing/en/jak-to-funguje", "en"],
    ["/landing/privacy", "cs"],
    ["/landing/sk/privacy", "sk"],
  ] as const)("reads %s as %s", (pathname, language) => {
    expect(landingLanguageFromPath(pathname, paykySite)).toBe(language)
  })
})

describe("a landing at the domain's root", () => {
  test.each([
    ["/", "cs"],
    ["/en", "en"],
    ["/sk/", "sk"],
    ["/eet-2-0", "cs"],
    ["/en/jak-to-funguje", "en"],
    ["/en/privacy", "en"],
    ["/terminal", "cs"],
    ["/sk/terminal/", "sk"],
    ["/en/eet", "en"],
  ] as const)("reads %s as %s", (pathname, language) => {
    expect(landingLanguageFromPath(pathname, finitoSite)).toBe(language)
  })

  test("tells its documents apart", () => {
    expect(isLandingEetPath("/sk/eet-2-0", finitoSite)).toBe(true)
    expect(isLandingTechPath("/jak-to-funguje/", finitoSite)).toBe(true)
    expect(isLandingEetPath("/", finitoSite)).toBe(false)
    expect(isLandingTechPath("/landing/jak-to-funguje", finitoSite)).toBe(false)
    expect(isLandingPrivacyPath("/en/privacy", finitoSite)).toBe(true)
    expect(isLandingPrivacyPath("/landing/privacy", finitoSite)).toBe(false)
  })
})

describe("isLandingEetPath", () => {
  test.each([
    ["/landing/eet-2-0", true],
    ["/landing/en/eet-2-0/", true],
    ["/landing", false],
    ["/landing/en", false],
  ] as const)("reads %s as the EET page: %s", (pathname, isEet) => {
    expect(isLandingEetPath(pathname, paykySite)).toBe(isEet)
  })
})

describe("isLandingTechPath", () => {
  test.each([
    ["/landing/jak-to-funguje", true],
    ["/landing/sk/jak-to-funguje/", true],
    ["/landing/eet-2-0", false],
    ["/landing", false],
  ] as const)(
    "reads %s as the page on how Payky works: %s",
    (pathname, isTech) => {
      expect(isLandingTechPath(pathname, paykySite)).toBe(isTech)
    }
  )
})

describe("isLandingPrivacyPath", () => {
  test.each([
    ["/landing/privacy", true],
    ["/landing/en/privacy/", true],
    ["/landing/jak-to-funguje", false],
    ["/landing", false],
  ] as const)("reads %s as the privacy policy: %s", (pathname, isPrivacy) => {
    expect(isLandingPrivacyPath(pathname, paykySite)).toBe(isPrivacy)
  })
})

describe("isLandingTerminalPath", () => {
  test.each([
    ["/terminal", true],
    ["/en/terminal/", true],
    ["/sk/terminal", true],
    ["/privacy", false],
    ["/", false],
    ["/landing/terminal", false],
  ] as const)(
    "reads %s on Finito's landing as the card terminal documentation: %s",
    (pathname, isTerminal) => {
      expect(isLandingTerminalPath(pathname, finitoSite)).toBe(isTerminal)
    }
  )

  // Only Finito's landing has the document (landing/0015).
  test.each(["/landing/terminal", "/landing/en/terminal", "/terminal"])(
    "finds no card terminal documentation at %s on Payky's landing",
    (pathname) => {
      expect(paykySite.terminal).toBeUndefined()
      expect(isLandingTerminalPath(pathname, paykySite)).toBe(false)
    }
  )
})

describe("isLandingCertificatePath", () => {
  test.each([
    ["/eet", true],
    ["/en/eet/", true],
    ["/sk/eet", true],
    ["/eet-2-0", false],
    ["/landing/eet", false],
  ] as const)(
    "reads %s on Finito's landing as the certificate handoff: %s",
    (pathname, isCertificate) => {
      expect(isLandingCertificatePath(pathname, finitoSite)).toBe(isCertificate)
    }
  )

  // Only Finito's landing has the page (eet/0016).
  test("finds no certificate handoff on Payky's landing", () => {
    expect(paykySite.certificate).toBeUndefined()
    expect(isLandingCertificatePath("/landing/eet", paykySite)).toBe(false)
  })
})

describe("isLandingStartPath", () => {
  test.each([
    ["/zaciname", true, "cs"],
    ["/en/zaciname/", true, "en"],
    ["/sk/zaciname", true, "sk"],
    ["/napoveda", false, "cs"],
    ["/landing/zaciname", false, "cs"],
  ] as const)(
    "reads %s on Finito's landing as getting started: %s, in %s",
    (pathname, isStart, language) => {
      expect(isLandingStartPath(pathname, finitoSite)).toBe(isStart)
      expect(landingLanguageFromPath(pathname, finitoSite)).toBe(language)
    }
  )

  // Only Finito's landing has the page (landing/0021).
  test("finds no getting started on Payky's landing", () => {
    expect(paykySite.start).toBeUndefined()
    expect(isLandingStartPath("/landing/zaciname", paykySite)).toBe(false)
  })
})

describe("landingHelpSlugFromPath", () => {
  test.each([
    ["/napoveda", null, "cs"],
    ["/en/napoveda/", null, "en"],
    ["/napoveda/instalace", "instalace", "cs"],
    ["/sk/napoveda/zaloha-uctu/", "zaloha-uctu", "sk"],
    ["/en/napoveda/vraceni-penez", "vraceni-penez", "en"],
    ["/napovedaa", undefined, "cs"],
    ["/en/terminal", undefined, "en"],
  ] as const)(
    "reads %s on Finito's landing as the help center's %s, in %s",
    (pathname, slug, language) => {
      expect(landingHelpSlugFromPath(pathname, finitoSite)).toBe(slug)
      expect(landingLanguageFromPath(pathname, finitoSite)).toBe(language)
    }
  )

  // Only Finito's landing has a help center (landing/0018).
  test("finds no help center on Payky's landing", () => {
    expect(paykySite.help).toBeUndefined()
    expect(
      landingHelpSlugFromPath("/landing/napoveda/instalace", paykySite)
    ).toBeUndefined()
  })
})

describe("preferredLandingLanguage", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const stubBrowser = (stored: string | null) => {
    vi.stubGlobal("navigator", { language: "en-US" })
    vi.stubGlobal("localStorage", { getItem: () => stored })
  }

  test("is Czech whatever the browser's language", () => {
    stubBrowser(null)
    expect(preferredLandingLanguage()).toBe("cs")
  })

  test("is the language picked on the landing page before", () => {
    stubBrowser(JSON.stringify("sk"))
    expect(preferredLandingLanguage()).toBe("sk")
  })
})

describe("install language", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const stubStorage = () => {
    const items = new Map<string, string>()
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    })
  }

  test("keeps the language the app was installed in until onboarding opens", () => {
    stubStorage()
    expect(readInstallLanguage()).toBeUndefined()

    rememberInstallLanguage("sk")
    expect(readInstallLanguage()).toBe("sk")
    expect(readInstallLanguage()).toBe("sk")

    markAppEntered()
    expect(readInstallLanguage()).toBeUndefined()
  })
})
