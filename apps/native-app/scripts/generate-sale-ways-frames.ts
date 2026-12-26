// Films the ways of selling for the landing's home page (landing/0029):
// `bun run docs:sale-ways` (root). Drives Finito's e2e web export, as the
// documentation screenshots do, through one sale of each way in every
// language and keeps a picture of the screen after every tap, in the phone
// frame, with the place of the tap that follows:
// docs/sale-ways/<language>/<step>-<n>.webp and docs/sale-ways/frames.json.
// PAYKY_SCREENSHOT_SKIP_BUILD=1 reuses the last export.

import { mkdir, rm } from "node:fs/promises"
import { join, resolve } from "node:path"
import { composeMockup } from "@payky/doc-mockups/compose-mockup"
import {
  captureHeight,
  captureWidth,
  computeFramedContentLayout,
  deviceScaleFactor,
  frameHeight,
  frameScreenHeight,
  frameScreenLeft,
  frameScreenTop,
  frameScreenWidth,
  frameWidth,
} from "@payky/doc-mockups/phone-frame-geometry"
import type { SaleWayFrame } from "@payky/doc-mockups/sale-way-frames"
import {
  billCartByLanguage,
  billCatalogByLanguage,
  type CatalogItem,
  type DocumentationLanguage,
  documentationLanguages,
  paymentAmountByLanguage,
  splitCartByLanguage,
  tableNamesByLanguage,
} from "@payky/doc-mockups/screenshot-content"
import { expect, type Locator, type Page } from "@playwright/test"
import { createEnv } from "@t3-oss/env-core"
import { $ } from "bun"
import sharp from "sharp"
import { encode } from "uqr"
import { z } from "zod"
import { palette } from "../src/theme/palette.ts"
import { serveCafeLibrary } from "./screenshots/cafe-library.ts"
import { resetDocumentScroll } from "./screenshots/finito-scenarios.ts"
import {
  addArea,
  addCart,
  addCatalogItem,
  addTableToArea,
  areaNamesByLanguage,
  arrangePlan,
  assignTable,
  completeOnboarding,
  escapeRegExp,
  leaveBill,
  showPlan,
  startNewBill,
  translate,
} from "./screenshots/finito-steps.ts"
import { startScenarioWebs } from "./screenshots/finito-web.ts"

const env = createEnv({
  server: {
    PAYKY_SCREENSHOT_SKIP_BUILD: z.stringbool().default(false),
    PAYKY_SCREENSHOT_WEB_PORT: z.coerce.number().int().default(8793),
    PAYKY_SCREENSHOT_MOCK_PORT: z.coerce.number().int().default(8794),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const appDir = resolve(import.meta.dirname, "..")
const rawDirectory = join(appDir, ".tmp/sale-ways")
const outputDirectory = join(appDir, "docs/sale-ways")

/** Twice the widest the landing draws the phone. */
const outputWidth = 640

const content = computeFramedContentLayout(captureWidth, captureHeight)

/** A place in the captured viewport, in percent of the framed picture. */
function framedPlace(x: number, y: number) {
  const left =
    frameScreenLeft +
    frameScreenWidth *
      (content.leftFraction + (x / captureWidth) * content.widthFraction)
  const top =
    frameScreenTop +
    frameScreenHeight *
      (content.topFraction + (y / captureHeight) * content.heightFraction)
  const percent = (value: number, of: number) =>
    Math.round((value / of) * 1000) / 10
  return { left: percent(left, frameWidth), top: percent(top, frameHeight) }
}

type Film = Awaited<ReturnType<typeof startFilm>>

/** Records a page's screens step by step, a picture per tap. */
async function startFilm(page: Page, language: DocumentationLanguage) {
  const steps: Record<string, SaleWayFrame[]> = {}
  let step = ""

  const shoot = async (frame: Omit<SaleWayFrame, "file">) => {
    await page.mouse.move(0, 0)
    await resetDocumentScroll(page)
    const frames = steps[step] ?? []
    steps[step] = frames
    const file = `${step}-${frames.length + 1}`
    frames.push({ file, ...frame })
    const path = `${rawDirectory}/${language}/${file}`
    await page.screenshot({ path: `${path}.png` })
    await composeMockup({
      rawPath: `${path}.png`,
      mockupPath: `${path}.webp`,
      background: palette.dark.background,
    })
    await sharp(`${path}.webp`)
      .resize({ width: outputWidth })
      .webp({ quality: 82, effort: 6 })
      .toFile(`${outputDirectory}/${language}/${file}.webp`)
  }

  return {
    steps,
    /** The frames from here on belong to the landing's step `name`. */
    step: (name: string) => {
      step = name
    },
    /** The screen as it is, then a tap on `target`. */
    tap: async (target: Locator, frame: Omit<SaleWayFrame, "file"> = {}) => {
      const box = await target.boundingBox()
      if (box === null) throw new Error(`Nothing to tap in ${step}.`)
      await shoot({
        ...frame,
        tap: framedPlace(box.x + box.width / 2, box.y + box.height / 2),
      })
      await target.click()
      await page.mouse.move(0, 0)
      // A sheet slides in, a screen changes; a key is there at once.
      await page.waitForTimeout(500)
    },
    /** The screen as it is, after which nothing is tapped. */
    hold: (frame: Omit<SaleWayFrame, "file"> = {}) => shoot(frame),
  }
}

/** Payments go straight to their QR code, without asking for a tip. */
async function turnOffTips(page: Page, language: DocumentationLanguage) {
  await page.goto("/settings/tips")
  const enabled = page.getByRole("switch", {
    name: translate(language, "settings.tips.enabled.label"),
  })
  await enabled.click()
  await expect(enabled).not.toBeChecked()
  await page.waitForTimeout(500)
}

const payButton = (page: Page, language: DocumentationLanguage) =>
  page
    .getByRole("button", {
      name: new RegExp(`^${escapeRegExp(translate(language, "home.pay"))}`),
    })
    .last()

const addButton = (
  page: Page,
  language: DocumentationLanguage,
  { name }: CatalogItem
) =>
  page.getByRole("button", {
    name: translate(language, "bill.brick.add.aria", { name }),
  })

/** What the filmed QR code says, so nobody sends money by it. */
const sampleQrText = "FINITO - UKAZKA / SAMPLE - NOT A PAYMENT"

/**
 * Waits until the payment offers its QR code and has it say `sampleQrText`,
 * in as many modules as the payment's: it looks the same and pays nothing.
 */
async function waitForSampleQr(page: Page, language: DocumentationLanguage) {
  await expect(
    page.getByRole("button", {
      name: translate(language, "paymentWait.copyQr"),
    })
  ).toBeEnabled()
  await page.waitForTimeout(300)
  const modules = page.locator('svg path[d*="h1v1h-1z"]')
  await expect(modules).toHaveCount(1)
  // The code's side in modules, less its quiet zone (components/qr-code.tsx).
  const side = await modules.evaluate(
    (path) => (path.closest("svg")?.viewBox.baseVal.width ?? 0) - 4
  )
  const version = (side - 17) / 4
  const { data, size } = encode(sampleQrText, {
    ecc: "M",
    border: 0,
    minVersion: version,
    maxVersion: version,
  })
  expect(size).toBe(side)
  const path = data
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))
    )
    .join("")
  await modules.evaluate((element, d) => element.setAttribute("d", d), path)
}

/** The transfer confirmed on the payment, whose screen then says it is paid. */
async function confirmPaid(
  page: Page,
  language: DocumentationLanguage,
  film: Film,
  frame: Omit<SaleWayFrame, "file"> = {}
) {
  await film.tap(
    page.getByRole("button", {
      name: translate(language, "paymentWait.ibanPaid.action"),
    }),
    frame
  )
  await page
    .getByRole("heading", { name: translate(language, "paymentWait.paid") })
    .waitFor()
  await page.waitForTimeout(1000)
  await film.hold({ shows: "check" })
}

/**
 * `items` in the page's language at the Czech prices: every account sells in
 * koruna (onboarding/0001), where the documentation's other prices are too low
 * to be believed.
 */
const inKoruna = <Item extends CatalogItem>(
  items: Readonly<Record<DocumentationLanguage, ReadonlyArray<Item>>>,
  language: DocumentationLanguage
): ReadonlyArray<Item> =>
  items[language].map((item, index) => ({
    ...item,
    price: items.cs[index]?.price ?? item.price,
  }))

type FilmSale = (
  page: Page,
  language: DocumentationLanguage,
  film: Film
) => Promise<void>

/** An amount on the keypad, its QR code, the transfer received. */
const filmAmount: FilmSale = async (page, language, film) => {
  await completeOnboarding(page, language)
  await turnOffTips(page, language)
  await page.goto("/")
  await payButton(page, language).waitFor()

  film.step("amount-1")
  for (const key of paymentAmountByLanguage.cs) {
    await film.tap(page.getByRole("button", { name: key, exact: true }))
  }
  await film.tap(payButton(page, language))

  film.step("amount-2")
  await waitForSampleQr(page, language)
  await film.hold({ shows: "qr" })

  film.step("amount-3")
  await confirmPaid(page, language, film)
}

/** Items with their pictures put on a bill, the bill looked over, its payment. */
const filmBill: FilmSale = async (page, language, film) => {
  await serveCafeLibrary(page)
  await completeOnboarding(page, language, "pos")
  await turnOffTips(page, language)
  for (const item of inKoruna(billCatalogByLanguage, language)) {
    await addCatalogItem(page, language, item, { fromLibrary: true })
  }
  await page.goto("/")
  await startNewBill(page, language)
  await page.waitForTimeout(500)

  film.step("bill-1")
  for (const item of billCartByLanguage[language]) {
    for (let count = 0; count < item.quantity; count += 1) {
      await film.tap(addButton(page, language, item))
    }
  }
  await film.hold()

  film.step("bill-2")
  await film.tap(page.getByTestId("bill-summary-trigger"))
  await film.tap(payButton(page, language))

  film.step("bill-3")
  await waitForSampleQr(page, language)
  await confirmPaid(page, language, film, { shows: "qr" })
}

/** A table opened on the floor plan, its bill, one guest's share of it paid. */
const filmTables: FilmSale = async (page, language, film) => {
  await serveCafeLibrary(page)
  await completeOnboarding(page, language, "pos")
  await turnOffTips(page, language)
  for (const item of inKoruna(billCatalogByLanguage, language)) {
    await addCatalogItem(page, language, item, { fromLibrary: true })
  }
  const [hall] = areaNamesByLanguage[language]
  // Upright, as the phone is, with room for all six tables.
  await addArea(page, language, hall, { width: 5, depth: 7.5 })
  const tables = tableNamesByLanguage[language]
  for (const name of tables) {
    await addTableToArea(page, language, {
      area: hall,
      name,
      seats: "4",
    })
  }
  await arrangePlan(page, language, tables[0])
  await page.goto("/")
  const cart = inKoruna(splitCartByLanguage, language)
  for (const name of [tables[0], tables[1], tables[1]]) {
    await startNewBill(page, language)
    await assignTable(page, language, name)
    await addCart(page, language, cart.slice(1))
    await leaveBill(page, language)
  }
  await showPlan(page, language, hall)
  // The last bill's lines come in a moment after it.
  await page.waitForTimeout(1000)

  film.step("tables-1")
  await film.tap(page.getByTestId("plan-table").filter({ hasText: tables[3] }))

  film.step("tables-2")
  for (const item of cart) {
    for (let count = 0; count < item.quantity; count += 1) {
      await film.tap(addButton(page, language, item))
    }
  }
  await film.hold()

  film.step("tables-3")
  await film.tap(
    page.getByRole("button", {
      name: translate(language, "bill.split.button.aria"),
    })
  )
  const dialog = page.getByRole("dialog")
  for (const item of cart.slice(1)) {
    await film.tap(
      dialog.getByRole("button", {
        name: translate(language, "bill.split.increase.aria", {
          name: item.name,
        }),
      })
    )
  }
  await film.tap(
    dialog.getByRole("button", {
      name: translate(language, "bill.split.confirm"),
      exact: true,
    })
  )

  film.step("tables-4")
  await page.waitForTimeout(1000)
  await film.tap(payButton(page, language))
  await waitForSampleQr(page, language)
  await confirmPaid(page, language, film, { shows: "qr" })
}

async function run(): Promise<void> {
  await Promise.all(
    [rawDirectory, outputDirectory].map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  )
  await using web = await startScenarioWebs({
    switchio: true,
    appDir,
    webDir: join(appDir, ".tmp/docs-web"),
    webPort: env.PAYKY_SCREENSHOT_WEB_PORT,
    mockPort: env.PAYKY_SCREENSHOT_MOCK_PORT,
    skipBuild: env.PAYKY_SCREENSHOT_SKIP_BUILD,
  })

  const filmed = await Promise.all(
    documentationLanguages.map(async (language) => {
      await Promise.all(
        [rawDirectory, outputDirectory].map((directory) =>
          mkdir(`${directory}/${language}`, { recursive: true })
        )
      )
      const flows = await Promise.all(
        [filmAmount, filmBill, filmTables].map(async (filmSale) => {
          const context = await web.newContext({
            switchio: true,
            language,
            viewport: { width: captureWidth, height: captureHeight },
            deviceScaleFactor,
          })
          const page = await context.newPage()
          const film = await startFilm(page, language)
          try {
            await filmSale(page, language, film)
          } catch (error) {
            await page.screenshot({
              path: `${rawDirectory}/${language}/failed-${filmSale.name}.png`,
            })
            throw error
          }
          await context.close()
          return film.steps
        })
      )
      return [language, Object.assign({}, ...flows)] as const
    })
  )

  const manifest = join(outputDirectory, "frames.json")
  await Bun.write(manifest, JSON.stringify(Object.fromEntries(filmed)))
  await $`bun x biome format --write ${manifest}`.quiet()
  await rm(rawDirectory, { recursive: true, force: true })
}

await run()
