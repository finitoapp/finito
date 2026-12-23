// Generates Finito's documentation screenshots and phone mockups:
// `bun run docs:screenshots:native` (root). Builds the web export pointed at
// the e2e mock server (e2e/scripts/point-at-mocks.ts), drives it with
// Playwright in every language at the capture viewport the web app's
// screenshots use, and composes each capture through @payky/doc-mockups into
// docs/screenshots/<language>/<shot>.png and docs/mockup/<language>/<shot>.webp,
// in the dark theme, and docs/mockup-light/<language>/<shot>.webp in the light
// one, which the help center shows on its light page (landing/0023). A
// scenario's `desktopShots` are also taken in a desktop window, dark and
// unframed, into docs/desktop/<language>/<shot>.webp (landing/0025).
// PAYKY_SCREENSHOT_THEMES=light regenerates only that theme;
// PAYKY_SCREENSHOT_SCENARIOS=home,stats regenerates only those scenarios;
// PAYKY_SCREENSHOT_SKIP_BUILD=1 reuses the last export.

import { mkdir, rm } from "node:fs/promises"
import { join, resolve } from "node:path"
import {
  composeMockup,
  type MockupTheme,
} from "@payky/doc-mockups/compose-mockup"
import {
  captureHeight,
  captureWidth,
  deviceScaleFactor,
} from "@payky/doc-mockups/phone-frame-geometry"
import { documentationLanguages } from "@payky/doc-mockups/screenshot-content"
import { createEnv } from "@t3-oss/env-core"
import sharp from "sharp"
import { z } from "zod"
import { palette } from "../src/theme/palette.ts"
import {
  resetDocumentScroll,
  type Shoot,
  scenarios,
} from "./screenshots/finito-scenarios.ts"
import { startScenarioWebs } from "./screenshots/finito-web.ts"
import { listFromCommas } from "./screenshots/list-from-commas.ts"

const themes: ReadonlyArray<MockupTheme> = ["dark", "light"]

const env = createEnv({
  server: {
    PAYKY_SCREENSHOT_SCENARIOS: listFromCommas.optional(),
    PAYKY_SCREENSHOT_THEMES: listFromCommas
      .pipe(z.array(z.enum(themes)).nonempty())
      .default([...themes]),
    PAYKY_SCREENSHOT_SKIP_BUILD: z.stringbool().default(false),
    // Not the e2e runner's ports, so both can run at once.
    PAYKY_SCREENSHOT_WEB_PORT: z.coerce.number().int().default(8793),
    PAYKY_SCREENSHOT_MOCK_PORT: z.coerce.number().int().default(8794),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const phoneViewport = { width: captureWidth, height: captureHeight }
/** A small laptop's window, and the width its picture is kept at. */
const desktopViewport = { width: 1280, height: 800 }
const desktopOutputWidth = 2240

const appDir = resolve(import.meta.dirname, "..")
const rawScreenshotsDirectory = join(appDir, ".tmp/docs-screenshots")
const screenshotsDirectory = join(appDir, "docs/screenshots")
const desktopDirectory = join(appDir, "docs/desktop")
const mockupsDirectories: Readonly<Record<MockupTheme, string>> = {
  dark: join(appDir, "docs/mockup"),
  light: join(appDir, "docs/mockup-light"),
}

const selectedScenarios =
  env.PAYKY_SCREENSHOT_SCENARIOS === undefined
    ? scenarios
    : scenarios.filter((scenario) =>
        env.PAYKY_SCREENSHOT_SCENARIOS?.includes(scenario.name)
      )

if (selectedScenarios.length === 0) {
  throw new Error(
    `No screenshot scenario matched: ${env.PAYKY_SCREENSHOT_SCENARIOS?.join(", ") ?? ""}.`
  )
}

async function run(): Promise<void> {
  await rm(rawScreenshotsDirectory, { recursive: true, force: true })
  await using web = await startScenarioWebs({
    switchio: selectedScenarios.some((scenario) => scenario.switchio === true),
    appDir,
    webDir: join(appDir, ".tmp/docs-web"),
    webPort: env.PAYKY_SCREENSHOT_WEB_PORT,
    mockPort: env.PAYKY_SCREENSHOT_MOCK_PORT,
    skipBuild: env.PAYKY_SCREENSHOT_SKIP_BUILD,
  })

  try {
    // The languages at once: a scenario shares nothing with another but the
    // mock server, which keeps no state.
    await Promise.all(
      documentationLanguages.map(async (language) => {
        await Promise.all(
          [
            rawScreenshotsDirectory,
            screenshotsDirectory,
            desktopDirectory,
            ...Object.values(mockupsDirectories),
          ].map((directory) =>
            mkdir(`${directory}/${language}`, { recursive: true })
          )
        )

        for (const theme of env.PAYKY_SCREENSHOT_THEMES) {
          for (const scenario of selectedScenarios) {
            console.info(
              `Generating ${language} ${theme} documentation screenshot: ${scenario.name}`
            )
            // A context of its own: a fresh app, onboarded anew.
            const context = await web.newContext({
              switchio: scenario.switchio,
              language,
              viewport: phoneViewport,
              deviceScaleFactor,
              colorScheme: theme,
            })
            const page = await context.newPage()
            const shoot: Shoot = async (name, prepare) => {
              await prepare?.(page)
              await resetDocumentScroll(page)
              const rawPath = `${rawScreenshotsDirectory}/${language}/${name}.png`
              await page.screenshot({ path: rawPath })
              await composeMockup({
                rawPath,
                screenshotPath:
                  theme === "dark"
                    ? `${screenshotsDirectory}/${language}/${name}.png`
                    : undefined,
                mockupPath: `${mockupsDirectories[theme]}/${language}/${name}.webp`,
                background:
                  theme === "dark" ? palette.dark.background : undefined,
                theme,
              })
              if (
                theme === "dark" &&
                scenario.desktopShots?.includes(name) === true
              ) {
                await page.setViewportSize(desktopViewport)
                // The rail and the wide layout take the phone's place.
                await page.waitForTimeout(1000)
                await sharp(await page.screenshot())
                  .resize({ width: desktopOutputWidth })
                  .webp({ quality: 90 })
                  .toFile(`${desktopDirectory}/${language}/${name}.webp`)
                await page.setViewportSize(phoneViewport)
                await page.waitForTimeout(500)
              }
            }

            try {
              await scenario.capture(page, language, shoot)
            } finally {
              await context.close()
            }
          }
        }
      })
    )
  } finally {
    await rm(rawScreenshotsDirectory, { recursive: true, force: true })
  }
}

await run()
