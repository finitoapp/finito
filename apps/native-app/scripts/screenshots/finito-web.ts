import { rm } from "node:fs/promises"
import type { DocumentationLanguage } from "@payky/doc-mockups/screenshot-content"
import { type Browser, type BrowserContext, chromium } from "@playwright/test"
import { $ } from "bun"
import { serveMocks } from "../../e2e/scripts/mock-server.ts"
import { pointAtMocks } from "../../e2e/scripts/point-at-mocks.ts"
import { serveWeb } from "../../e2e/scripts/serve-web.ts"

/**
 * Finito's web export served over the e2e mock server, with a browser to
 * drive it: what the documentation screenshots
 * (generate-doc-screenshots.ts) and the Google Play listing
 * (generate-google-play-assets.ts) capture. The mock server's port is built
 * into the export, so each script keeps its own `webDir` and ports.
 */
export interface FinitoWeb extends AsyncDisposable {
  readonly browser: Browser
  /**
   * A fresh app, in `language` and `colorScheme` (dark unless given), at
   * `viewport` and `deviceScaleFactor`.
   */
  readonly newContext: (options: {
    readonly language: DocumentationLanguage
    readonly viewport: { readonly width: number; readonly height: number }
    readonly deviceScaleFactor: number
    readonly colorScheme?: "dark" | "light"
  }) => Promise<BrowserContext>
}

// The app picks its first language from the browser's.
const localeByLanguage: Record<DocumentationLanguage, string> = {
  en: "en-US",
  cs: "cs-CZ",
  sk: "sk-SK",
}

export async function startFinitoWeb({
  appDir,
  webDir,
  webPort,
  mockPort,
  skipBuild,
  e2e = false,
}: {
  readonly appDir: string
  readonly webDir: string
  readonly webPort: number
  readonly mockPort: number
  /** Reuses the export already in `webDir`. */
  readonly skipBuild: boolean
  /**
   * Builds with `EXPO_PUBLIC_PAYKY_E2E=1`, which the fake SwitchioPay needs
   * (src/e2e/e2e-switchio-presets.ts), into a `webDir` of its own: an e2e
   * build also changes how the page scrolls and types
   * (src/e2e/e2e-setup.web.ts), so the marketing screenshots keep the plain
   * export.
   */
  readonly e2e?: boolean
}): Promise<FinitoWeb> {
  pointAtMocks("127.0.0.1", mockPort)
  if (!skipBuild) {
    await rm(webDir, { recursive: true, force: true })
    if (e2e) {
      // Expo inlines EXPO_PUBLIC_* when it transforms a module: --clear
      // keeps a cached plain transform out of the e2e build.
      await $`bun x expo export --platform web --clear --output-dir ${webDir}`
        .cwd(appDir)
        .env({ ...process.env, EXPO_PUBLIC_PAYKY_E2E: "1" })
    } else {
      await $`bun x expo export --platform web --output-dir ${webDir}`.cwd(
        appDir
      )
    }
  }

  const mocks = serveMocks(mockPort)
  const server = serveWeb(webDir, webPort)
  const browser = await chromium.launch()

  return {
    browser,
    newContext: ({
      language,
      viewport,
      deviceScaleFactor,
      colorScheme = "dark",
    }) =>
      browser.newContext({
        baseURL: `http://127.0.0.1:${webPort}`,
        colorScheme,
        deviceScaleFactor,
        locale: localeByLanguage[language],
        reducedMotion: "reduce",
        timezoneId: "Europe/Prague",
        viewport,
      }),
    async [Symbol.asyncDispose]() {
      await browser.close()
      server.stop(true)
      mocks.stop(true)
    },
  }
}

/** A fresh app for a scenario, as `FinitoWeb.newContext` makes one. */
export interface ScenarioWebs extends AsyncDisposable {
  readonly browser: Browser
  /**
   * `switchio` (`ScreenshotScenario.switchio`) opens the app on the e2e
   * export with the fake SwitchioPay approving at every load; otherwise on
   * the plain export.
   */
  readonly newContext: (
    options: Parameters<FinitoWeb["newContext"]>[0] & {
      readonly switchio?: boolean
    }
  ) => Promise<BrowserContext>
}

/**
 * The plain export, and beside it, when a scenario needs the card payment
 * method, an e2e export (`webDir` with `-e2e`, ports 10 up) whose fake
 * SwitchioPay offers it: the plain export keeps every other shot.
 */
export async function startScenarioWebs({
  switchio,
  ...options
}: Omit<Parameters<typeof startFinitoWeb>[0], "e2e"> & {
  readonly switchio: boolean
}): Promise<ScenarioWebs> {
  const plain = await startFinitoWeb(options)
  const e2e = switchio
    ? await startFinitoWeb({
        ...options,
        webDir: `${options.webDir}-e2e`,
        webPort: options.webPort + 10,
        mockPort: options.mockPort + 10,
        e2e: true,
      })
    : undefined

  return {
    browser: plain.browser,
    async newContext({ switchio: needsSwitchio = false, ...context }) {
      if (!needsSwitchio) return plain.newContext(context)
      if (e2e === undefined) {
        throw new Error("No e2e export started for a SwitchioPay scenario.")
      }
      const created = await e2e.newContext(context)
      // As switchioOnEveryLoad (finito-steps.ts), for every page of it.
      await created.addInitScript(() => {
        ;(window as { __e2eSwitchioScenario?: string }).__e2eSwitchioScenario =
          "approved"
      })
      return created
    },
    async [Symbol.asyncDispose]() {
      await e2e?.[Symbol.asyncDispose]()
      await plain[Symbol.asyncDispose]()
    },
  }
}
