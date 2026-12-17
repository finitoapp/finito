import {
  documentPrintout,
  documentPrintoutHtml,
} from "@payky/app-shared/document-printout"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type {
  DocumentLine,
  TaxDocumentContent,
} from "@payky/core/modules/tax-document/tax-document-types"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import type { Page } from "@playwright/test"
import { addCatalogItem, startNewBill } from "./support/bill.ts"
import { setUpDocuments } from "./support/documents.ts"
import { expect, test } from "./support/fixtures.ts"
import { nameParam, translate, translateValue } from "./support/i18n.ts"
import { gotoPage, menuButton } from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import { chargeInCashAndOpenThePayment } from "./support/payment.ts"

declare global {
  interface Window {
    __e2eBrowserPrints?: number
  }
}

const printLabel = translate("en", "paymentDetail.taxDocument.printInBrowser")
const millimetresPerPoint = 25.4 / 72

const catalog = [
  { name: "Espresso", price: "65" },
  { name: "Croissant", price: "45" },
  { name: "Domácí koláč", price: "55" },
]

const documentCard = (page: Page) => page.getByTestId("payment-detail-document")
const printout = (page: Page) => page.locator("#document-printout")
const printoutRow = (page: Page, text: string) =>
  printout(page).locator("div", { hasText: text })
const white = "rgb(255, 255, 255)"

async function sellInCash(
  page: Page,
  names: ReadonlyArray<string>
): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" })
  await menuButton(page, "en").waitFor()
  await startNewBill(page, "en")
  for (const [index, name] of names.entries()) {
    await page
      .getByRole("button", { name: nameParam("bill.brick.add.aria", name) })
      .click()
    await expect(
      page
        .getByText(translateValue("en", "bill.itemsCount", index + 1), {
          exact: true,
        })
        .first()
    ).toBeVisible()
  }
  await chargeInCashAndOpenThePayment(page, "en")
}

async function holdTheBrowserPrint(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__e2eBrowserPrints = 0
    window.print = () => {
      window.__e2eBrowserPrints = (window.__e2eBrowserPrints ?? 0) + 1
    }
  })
}

const browserPrints = (page: Page): Promise<number> =>
  page.evaluate(() => window.__e2eBrowserPrints ?? 0)

const finishTheBrowserPrint = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.dispatchEvent(new Event("afterprint"))
  })

async function printedPdf(
  page: Page
): Promise<{ readonly pages: number; readonly widthMm: number }> {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1")
  const mediaBox = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+[\d.]+\s*\]/u.exec(pdf)
  return {
    pages: pdf.match(/\/Type\s*\/Page(?!s)\b/gu)?.length ?? 0,
    widthMm: Math.round(Number(mediaBox?.[1]) * millimetresPerPoint),
  }
}

async function generatedPng(
  page: Page,
  size: { readonly width: number; readonly height: number }
): Promise<Buffer> {
  const bytes = await page.evaluate(async ({ width, height }) => {
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext("2d")
    if (context === null) throw new Error("no 2d canvas")
    context.fillStyle = "#fff"
    context.fillRect(0, 0, width, height)
    context.fillStyle = "#000"
    for (let x = 0; x < width; x += 64) context.fillRect(x, 0, 32, height)
    const blob = await canvas.convertToBlob({ type: "image/png" })
    return [...new Uint8Array(await blob.arrayBuffer())]
  }, size)
  return Buffer.from(bytes)
}

const soldLine = (name: string): DocumentLine => ({
  itemId: name,
  catalogItemId: null,
  name,
  quantity: 1,
  unitAmount: 1_000,
  amount: 1_000,
  discount: 0,
  ratePercentage: 2100,
  rateName: "Základní",
})

const documentOfLines = (count: number): TaxDocumentContent => {
  const total = count * 1_000
  const base = Math.round(total / 1.21)
  return testDocumentContent({
    lines: Array.from({ length: count }, (_, index) =>
      soldLine(`Položka ${index + 1}`)
    ),
    recap: [
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base,
        tax: total - base,
        total,
      },
    ],
    goodsTotal: total,
    paid: total,
  })
}

const imageOfHeight = (height: number): PrintRaster => ({
  width: 384,
  height,
  dots: new Uint8Array(48 * height).fill(0b11110000),
})

for (const { name, content, image } of [
  { name: "a document of 3 lines", content: documentOfLines(3), image: null },
  { name: "a document of 40 lines", content: documentOfLines(40), image: null },
  {
    name: "a document of 40 lines under an image 240 dots high",
    content: documentOfLines(40),
    image: imageOfHeight(240),
  },
]) {
  test(`the printout of ${name} renders to one PDF page 58 mm wide`, async ({
    page,
  }) => {
    await page.setContent(
      documentPrintoutHtml(
        documentPrintout(
          documentPrintRows(
            content,
            {
              type: "confirmed",
              pok: "b3a09b52-7c87-4014-a496-4c7a53cf9125-03",
            },
            image
          )
        )
      )
    )

    expect(await printedPdf(page)).toEqual({ pages: 1, widthMm: 58 })
  })
}

test("Print hands the browser one page 58 mm wide that holds only the document, and the app returns after it", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  for (const item of catalog) await addCatalogItem(page, "en", item)
  await setUpDocuments(page, { vatPayer: false, switchOn: true })

  await test.step("sell three items in cash and open the payment", async () => {
    await sellInCash(
      page,
      catalog.map((item) => item.name)
    )
  })

  await test.step("Print opens the browser's print", async () => {
    await holdTheBrowserPrint(page)
    await documentCard(page).getByRole("button", { name: printLabel }).click()
    await expect.poll(() => browserPrints(page)).toBe(1)
  })

  await test.step("in print media only the document shows, on white even under a dark theme", async () => {
    await page.emulateMedia({ colorScheme: "dark" })
    await expect(page.locator("html")).not.toHaveCSS("background-color", white)
    await page.emulateMedia({ media: "print", colorScheme: "dark" })
    await expect(page.locator("body > :visible")).toHaveCount(1)
    await expect(page.locator("html")).toHaveCSS("background-color", white)
    await expect(page.locator("body")).toHaveCSS("background-color", white)
    await expect(page.locator("body")).toHaveCSS("background-image", "none")
    await expect(printout(page)).toBeVisible()
    for (const text of [
      "Lípa Gastro s.r.o.",
      "Doklad o zaplacení",
      ...catalog.map((item) => item.name),
      "Zaplaceno",
    ]) {
      await expect(printout(page)).toContainText(text)
    }
    await expect(
      page.getByRole("heading", {
        name: translate("en", "paymentDetail.title"),
      })
    ).toBeHidden()
  })

  await test.step("the print is one page 58 mm wide", async () => {
    expect(await printedPdf(page)).toEqual({ pages: 1, widthMm: 58 })
  })

  await test.step("the app returns once the browser has printed", async () => {
    await finishTheBrowserPrint(page)
    await page.emulateMedia({ media: "screen", colorScheme: "light" })
    await expect(printout(page)).toHaveCount(0)
    await expect(
      page.getByRole("heading", {
        name: translate("en", "paymentDetail.title"),
      })
    ).toBeVisible()
  })
})

test("chooses an image in the documents section and reads it at the head of the printout, which stays one page", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  const [espresso] = catalog
  if (espresso === undefined) throw new Error("no espresso")
  await addCatalogItem(page, "en", espresso)
  await setUpDocuments(page, { vatPayer: false, switchOn: true })

  await test.step("choose a generated image of 768 by 480 pixels for the documents", async () => {
    await gotoPage(
      page,
      "/settings/legal-entity",
      "en",
      "settings.legalEntity.title"
    )
    await page
      .getByLabel(translate("en", "settings.documents.image"))
      .setInputFiles({
        name: "logo.png",
        mimeType: "image/png",
        buffer: await generatedPng(page, { width: 768, height: 480 }),
      })
    await expect(
      page.getByRole("img", {
        name: translate("en", "settings.documents.imagePreview"),
      })
    ).toHaveAttribute("height", "240")
  })

  await test.step("sell an espresso in cash and print its document", async () => {
    await sellInCash(page, [espresso.name])
    await holdTheBrowserPrint(page)
    await documentCard(page).getByRole("button", { name: printLabel }).click()
    await expect.poll(() => browserPrints(page)).toBe(1)
    await page.emulateMedia({ media: "print" })
  })

  await test.step("the printout starts with the image, 384 by 240 dots", async () => {
    const head = printout(page).locator(":scope > :first-child")
    await expect(head).toHaveJSProperty("tagName", "IMG")
    await expect(head).toHaveJSProperty("naturalWidth", 384)
    await expect(head).toHaveJSProperty("naturalHeight", 240)
  })

  await test.step("the business prints bold with its letters drawn twice a plain row's height, and the heading bold", async () => {
    const business = printoutRow(page, "Lípa Gastro s.r.o.")
    const plain = printoutRow(page, "Platba: hotově")
    const businessLetters = await business.locator("span").boundingBox()
    const plainRow = await plain.boundingBox()
    expect(businessLetters?.height).toBeCloseTo(2 * (plainRow?.height ?? 0), 1)
    await expect(business).toHaveCSS("font-weight", "700")
    await expect(plain).toHaveCSS("font-weight", "400")
    await expect(printoutRow(page, "Doklad o zaplacení")).toHaveCSS(
      "font-weight",
      "700"
    )
  })

  await test.step("the print with the image is still one page 58 mm wide", async () => {
    expect(await printedPdf(page)).toEqual({ pages: 1, widthMm: 58 })
  })
})
