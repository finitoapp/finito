import type { Page } from "@playwright/test"
import {
  addCatalogItem,
  addTaxRate,
  startBillWithCoffee,
  startNewBill,
} from "./support/bill.ts"
import { simulateBillModifiedDuringPayment } from "./support/collisions.ts"
import { setUpDocuments } from "./support/documents.ts"
import { expect, test } from "./support/fixtures.ts"
import { nameParam, translate, translateValue } from "./support/i18n.ts"
import {
  gotoPage,
  menuButton,
  waitForLocalWriteToSettle,
} from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import { markCashPaidAndSettle } from "./support/payment.ts"

const espresso = "Espresso"
const croissant = "Croissant"
const manualAmount = "e2e: concurrent addition"

const addBrick = (page: Page, name: string) =>
  page.getByRole("button", { name: nameParam("bill.brick.add.aria", name) })

const itemsOnBill = (page: Page, count: number) =>
  page
    .getByText(translateValue("en", "bill.itemsCount", count), { exact: true })
    .first()

const documentCard = (page: Page) => page.getByTestId("payment-detail-document")

const chooseRatesButton = (page: Page) =>
  documentCard(page).getByRole("button", {
    name: translate("en", "paymentDetail.taxDocument.chooseRates"),
  })

async function gotoHome(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" })
  await menuButton(page, "en").waitFor()
}

async function chargeInCashAndOpenThePayment(page: Page): Promise<void> {
  await page.getByRole("button", { name: translate("en", "home.pay") }).click()
  await page
    .getByRole("button", { name: translate("en", "paymentTip.none") })
    .click()
  await markCashPaidAndSettle(page, "en")
  await page
    .getByTestId("payment-paid-panel")
    .getByRole("button", { name: translate("en", "paymentWait.detail") })
    .click()
  await page
    .getByRole("heading", { name: translate("en", "paymentDetail.title") })
    .waitFor()
}

test("a VAT payer's cash payment gets a simplified tax document, read on the payment detail", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addTaxRate(page, "en", { name: "Reduced rate", rate: "12" })
  await addCatalogItem(page, "en", {
    name: espresso,
    price: "65",
    taxRateName: "Standard rate",
  })
  await addCatalogItem(page, "en", {
    name: croissant,
    price: "45",
    taxRateName: "Reduced rate",
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  await test.step("charge one espresso and two croissants in cash", async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    await addBrick(page, espresso).click()
    await expect(itemsOnBill(page, 1)).toBeVisible()
    await addBrick(page, croissant).click()
    await expect(itemsOnBill(page, 2)).toBeVisible()
    await addBrick(page, croissant).click()
    await expect(itemsOnBill(page, 3)).toBeVisible()
    await chargeInCashAndOpenThePayment(page)
  })

  await test.step("the payment detail shows the document with its number and a recap row per rate", async () => {
    const card = documentCard(page)

    await expect(card).toContainText("Zjednodušený daňový doklad")
    await expect(card).toContainText(/[0-9A-HJKMNP-TV-Z]{4}-\d{4}-000001/)
    await expect(card).toContainText("DIČ: CZ25596641")
    await expect(card).toContainText(/21 %\s*53,72\s*11,28\s*65,00/)
    await expect(card).toContainText(/12 %\s*80,36\s*9,64\s*90,00/)
    await expect(card).toContainText(/Celkem\s*155,00\sKč/)
    await expect(card).toContainText(/Platba\s*hotově/)
  })

  await test.step("the payment history marks nothing on a documented payment", async () => {
    await gotoPage(page, "/activity", "en", "activity.title")
    await expect(
      page.getByText(translate("en", "paymentHistory.documentWaits"))
    ).toHaveCount(0)
  })
})

test("a manual amount without a VAT rate waits until staff gives its rate on the payment detail, and the document lists it at that rate", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addCatalogItem(page, "en", {
    name: "Coffee",
    price: "65",
    taxRateName: "Standard rate",
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: false })
  let paymentDetailPath = ""

  await test.step("a bill opened before documents were on gets a manual amount without a rate from another device", async () => {
    const billId = await startBillWithCoffee(page, "en")
    await simulateBillModifiedDuringPayment(page, billId, "add")
    await expect(itemsOnBill(page, 2)).toBeVisible()
    await waitForLocalWriteToSettle(page)
  })

  await test.step("documents are switched on and the bill is paid in cash", async () => {
    await setUpDocuments(page, { vatPayer: true, switchOn: true })
    await chargeInCashAndOpenThePayment(page)
    paymentDetailPath = new URL(page.url()).pathname
  })

  await test.step("the payment detail names the manual amount and offers to choose its rate, never outside the app", async () => {
    const card = documentCard(page)

    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.wait.lineWithoutRate").replace(
        "{lines}",
        manualAmount
      )
    )
    await expect(chooseRatesButton(page)).toBeVisible()
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.outsideApp")
    )
    await expect(card).not.toContainText("Zjednodušený daňový doklad")
  })

  await test.step("the payment history marks the payment as waiting for its document", async () => {
    await gotoPage(page, "/activity", "en", "activity.title")
    await expect(
      page.getByText(translate("en", "paymentHistory.documentWaits"))
    ).toBeVisible()
  })

  await test.step("staff chooses 21 % for the manual amount and the document is issued at that rate", async () => {
    await gotoPage(page, paymentDetailPath, "en", "paymentDetail.title")
    await chooseRatesButton(page).click()
    const rateQuestion = page.getByRole("alertdialog")
    await expect(rateQuestion).toContainText(
      translate("en", "taxRatePrompt.line.title")
    )
    await expect(rateQuestion).toContainText(manualAmount)
    await rateQuestion
      .getByRole("button", { name: "Standard rate (21%)" })
      .click()

    const card = documentCard(page)
    await expect(card).toContainText("Zjednodušený daňový doklad")
    await expect(card).toContainText(`1× ${manualAmount}`)
    await expect(card).toContainText(/21 %\s*56,20\s*11,80\s*68,00/)
    await expect(chooseRatesButton(page)).toHaveCount(0)
  })

  await test.step("the payment history no longer marks the payment", async () => {
    await gotoPage(page, "/activity", "en", "activity.title")
    await expect(
      page.getByText(translate("en", "paymentHistory.documentWaits"))
    ).toHaveCount(0)
  })
})
