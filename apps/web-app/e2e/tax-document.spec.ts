import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { Page } from "@playwright/test"
import { routeFakeAres } from "./support/ares-mocks.ts"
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
import {
  claimTransferByHand,
  markCashPaidAndSettle,
  refundFromPaymentDetail,
} from "./support/payment.ts"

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
    await expect(card).toContainText(/\d{4}-[A-Z]+-000001/)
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

const buyerField = (page: Page, key: TranslationKey) =>
  documentCard(page).getByLabel(translate("en", key), { exact: true })

async function chargeTheItemInCash(
  page: Page,
  item: string,
  times: number
): Promise<void> {
  await gotoHome(page)
  await startNewBill(page, "en")
  for (let count = 1; count <= times; count += 1) {
    await addBrick(page, item).click()
    await expect(itemsOnBill(page, count)).toBeVisible()
  }
  await chargeInCashAndOpenThePayment(page)
}

test("a VAT payer's 12 400 Kč payment waits for its buyer, entered by its IČO, and its full tax document names the buyer and the unit price without VAT", async ({
  page,
}) => {
  test.slow()
  const ares = await routeFakeAres(page)
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addCatalogItem(page, "en", {
    name: "Degustační menu",
    price: "1550",
    taxRateName: "Standard rate",
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  await test.step("charge eight degustation menus in cash", async () => {
    await chargeTheItemInCash(page, "Degustační menu", 8)
  })

  await test.step("the payment detail asks for the buyer and says the document is due within 15 days", async () => {
    const card = documentCard(page)

    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.wait.buyer")
    )
    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.dueWithin15Days")
    )
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.outsideApp")
    )
  })

  await test.step("the IČO alone fills the buyer from the register, and saving it issues the document", async () => {
    await buyerField(
      page,
      "paymentDetail.taxDocument.buyer.registrationNumber"
    ).fill("88403173")
    await expect(
      buyerField(page, "paymentDetail.taxDocument.buyer.name")
    ).toHaveValue("Firma a.s.")
    await expect(
      buyerField(page, "paymentDetail.taxDocument.buyer.address")
    ).toHaveValue("Dlouhá 1, 110 00 Praha 1")
    await expect(
      buyerField(page, "paymentDetail.taxDocument.buyer.vatNumber")
    ).toHaveValue("CZ88403173")
    await documentCard(page)
      .getByRole("button", {
        name: translate("en", "paymentDetail.taxDocument.buyer.save"),
      })
      .click()
  })

  await test.step("the document is a Daňový doklad with the buyer and each line's unit price without VAT", async () => {
    const card = documentCard(page)

    await expect(card).toContainText("Daňový doklad")
    await expect(card).not.toContainText("Zjednodušený")
    await expect(card).toContainText("Odběratel:")
    await expect(card).toContainText("Firma a.s.")
    await expect(card).toContainText("Dlouhá 1, 110 00 Praha 1")
    await expect(card).toContainText("DIČ: CZ88403173")
    await expect(card).toContainText("8× Degustační menu")
    await expect(card).toContainText("bez DPH 1 280,99 za kus")
    await expect(card).toContainText(/21 %\s*10 247,93\s*2 152,07\s*12 400,00/)
    await expect(card).not.toContainText("IČO: 88403173")
    expect(ares.lookups).toEqual(["88403173"])
  })
})

test("a VAT payer's 25 000 Kč payment issued without a buyer gets a receipt that is not a tax document and states no VAT", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addCatalogItem(page, "en", {
    name: "Svatební menu",
    price: "12500",
    taxRateName: "Standard rate",
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  await test.step("charge two wedding menus in cash", async () => {
    await chargeTheItemInCash(page, "Svatební menu", 2)
  })

  await test.step("the payment detail says a document without a buyer is not a tax document before staff chooses", async () => {
    await expect(documentCard(page)).toContainText(
      translate("en", "paymentDetail.taxDocument.withoutBuyer.warning")
    )
    await documentCard(page)
      .getByRole("button", {
        name: translate("en", "paymentDetail.taxDocument.withoutBuyer.issue"),
      })
      .click()
  })

  await test.step("the document is a Doklad o zaplacení that says it is not a tax document, with no rate or VAT", async () => {
    const card = documentCard(page)

    await expect(card).toContainText("Doklad o zaplacení")
    await expect(card).toContainText("Není daňovým dokladem")
    await expect(card).toContainText("2× Svatební menu")
    await expect(card).toContainText(/Celkem\s*25 000,00\sKč/)
    await expect(card).not.toContainText("21 %")
    await expect(card).not.toContainText("Základ")
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.withoutBuyer.issue")
    )
  })
})

const documentNumber = /\d{4}-[A-Z]+-\d{6}/u

async function openTheOnlyRefund(page: Page): Promise<void> {
  const row = page.getByTestId("payment-detail-refund")
  await expect(row).toHaveCount(1)
  await row.click()
  await page
    .getByRole("heading", { name: translate("en", "refundDetail.title") })
    .waitFor()
}

const issueATaxDocumentButton = (page: Page) =>
  documentCard(page).getByRole("button", {
    name: translate("en", "paymentDetail.taxDocument.afterReceipt.issue"),
  })

async function chargeTwoWeddingMenusAndIssueWithoutABuyer(
  page: Page
): Promise<string> {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addCatalogItem(page, "en", {
    name: "Svatební menu",
    price: "12500",
    taxRateName: "Standard rate",
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: true })
  await chargeTheItemInCash(page, "Svatební menu", 2)
  await documentCard(page)
    .getByRole("button", {
      name: translate("en", "paymentDetail.taxDocument.withoutBuyer.issue"),
    })
    .click()
  await expect(documentCard(page)).toContainText("Není daňovým dokladem")
  return (
    (await documentCard(page).textContent())?.match(documentNumber)?.[0] ?? ""
  )
}

async function issueTheTaxDocumentForFirma(page: Page): Promise<void> {
  await issueATaxDocumentButton(page).click()
  await buyerField(
    page,
    "paymentDetail.taxDocument.buyer.registrationNumber"
  ).fill("88403173")
  await expect(
    buyerField(page, "paymentDetail.taxDocument.buyer.name")
  ).toHaveValue("Firma a.s.")
  await documentCard(page)
    .getByRole("button", {
      name: translate("en", "paymentDetail.taxDocument.buyer.save"),
    })
    .click()
  await expect(documentCard(page)).toContainText("Odběratel:")
}

test("a company that asks after a 25 000 Kč receipt without a buyer gets a Daňový doklad for the same payment, entered by its IČO, that names the receipt it replaces", async ({
  page,
}) => {
  test.slow()
  const ares = await routeFakeAres(page)
  let receiptNumber = ""

  await test.step("charge two wedding menus in cash and issue without a buyer", async () => {
    receiptNumber = await chargeTwoWeddingMenusAndIssueWithoutABuyer(page)
    await expect(documentCard(page)).toContainText("Doklad o zaplacení")
  })

  await test.step("the payment detail offers a tax document for a buyer and says it is due within 15 days", async () => {
    const card = documentCard(page)

    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.afterReceipt.offer")
    )
    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.dueWithin15Days")
    )
    await expect(issueATaxDocumentButton(page)).toBeVisible()
  })

  await test.step("the IČO alone fills the buyer from the register, and saving it issues the tax document", async () => {
    await issueTheTaxDocumentForFirma(page)
    expect(ares.lookups).toEqual(["88403173"])
  })

  await test.step("the Daňový doklad names the receipt, the buyer and the unit price without VAT, and the receipt says which document replaced it", async () => {
    const card = documentCard(page)
    const taxDocumentNumber = receiptNumber.replace(/\d{6}$/u, "000002")

    await expect(card).toContainText("Daňový doklad")
    await expect(card).toContainText(`Číslo${taxDocumentNumber}`)
    await expect(card).toContainText(`Nahrazuje${receiptNumber}`)
    await expect(card).toContainText("Firma a.s.")
    await expect(card).toContainText("DIČ: CZ88403173")
    await expect(card).toContainText("bez DPH 10 330,58 za kus")
    await expect(card).toContainText(/21 %\s*20 661,16\s*4 338,84\s*25 000,00/)
    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.replacedBy").replace(
        "{number}",
        taxDocumentNumber
      )
    )
    await expect(card).toContainText("Není daňovým dokladem")
  })

  await test.step("the payment does not have two documents, and no second tax document is offered", async () => {
    const card = documentCard(page)

    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.two")
    )
    await expect(issueATaxDocumentButton(page)).toHaveCount(0)
    await expect(
      card.getByRole("button", {
        name: translate("en", "paymentDetail.taxDocument.cancel"),
      })
    ).toHaveCount(0)
  })
})

test("refunding one menu after a tax document replaced the receipt issues an Opravný daňový doklad of the tax document, with its buyer", async ({
  page,
}) => {
  test.slow()
  await routeFakeAres(page)
  let taxDocumentNumber = ""

  await test.step("issue a receipt without a buyer, then the tax document for the buyer", async () => {
    const receiptNumber = await chargeTwoWeddingMenusAndIssueWithoutABuyer(page)
    await issueTheTaxDocumentForFirma(page)
    taxDocumentNumber = receiptNumber.replace(/\d{6}$/u, "000002")
  })

  await test.step("refund one wedding menu by items", async () => {
    await refundFromPaymentDetail(page, "en", { items: ["Svatební menu"] })
  })

  await test.step("the refund detail shows an Opravný daňový doklad of the tax document for -12 500,00, and no Vráceno celkem of a receipt", async () => {
    await openTheOnlyRefund(page)
    const card = page.getByTestId("refund-detail-document")

    await expect(card).toContainText("Opravný daňový doklad")
    await expect(card).toContainText(`K dokladu${taxDocumentNumber}`)
    await expect(card).toContainText("Firma a.s.")
    await expect(card).toContainText(/Rozdíl celkem\s*-12 500,00\sKč/u)
    await expect(card).not.toContainText("Vráceno celkem")
  })
})

test("refunding one of two croissants issues an Opravný daňový doklad, read on the refund detail with both numbers and -45,00", async ({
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
  let originalNumber = ""

  await test.step("charge one espresso and two croissants in cash and read the document's number", async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    await addBrick(page, espresso).click()
    await expect(itemsOnBill(page, 1)).toBeVisible()
    await addBrick(page, croissant).click()
    await expect(itemsOnBill(page, 2)).toBeVisible()
    await addBrick(page, croissant).click()
    await expect(itemsOnBill(page, 3)).toBeVisible()
    await chargeInCashAndOpenThePayment(page)
    await expect(documentCard(page)).toContainText(documentNumber)
    originalNumber =
      (await documentCard(page).textContent())?.match(documentNumber)?.[0] ?? ""
  })

  await test.step("refund one croissant by items", async () => {
    await refundFromPaymentDetail(page, "en", { items: [croissant] })
  })

  await test.step("the refund detail shows the corrective document with its own number, the original's and -45,00", async () => {
    await openTheOnlyRefund(page)
    const card = page.getByTestId("refund-detail-document")

    await expect(card).toContainText("Opravný daňový doklad")
    await expect(card).toContainText(`K dokladu${originalNumber}`)
    await expect(card).toContainText(
      originalNumber.replace(/\d{6}$/u, "000002")
    )
    await expect(card).toContainText(/12 %\s*-40,18\s*-4,82\s*-45,00/u)
    await expect(card).toContainText(/Rozdíl celkem\s*-45,00\sKč/u)
    await expect(card).toContainText(/Vráceno\s*hotově/u)
  })
})

test("refunding a non-payer's espresso issues a Doklad o vrácení platby without VAT", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addCatalogItem(page, "en", { name: espresso, price: "65" })
  await setUpDocuments(page, { vatPayer: false, switchOn: true })

  await test.step("charge one espresso in cash", async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    await addBrick(page, espresso).click()
    await expect(itemsOnBill(page, 1)).toBeVisible()
    await chargeInCashAndOpenThePayment(page)
    await expect(documentCard(page)).toContainText("Doklad o zaplacení")
  })

  await test.step("refund the espresso by items", async () => {
    await refundFromPaymentDetail(page, "en", { items: [espresso] })
  })

  await test.step("the refund detail shows a Doklad o vrácení platby for -65,00 with no rate", async () => {
    await openTheOnlyRefund(page)
    const card = page.getByTestId("refund-detail-document")

    await expect(card).toContainText("Doklad o vrácení platby")
    await expect(card).toContainText("Neplátce DPH")
    await expect(card).toContainText(/Vráceno celkem\s*-65,00\sKč/u)
    await expect(card).not.toContainText("Sazba")
    await expect(card).not.toContainText("DPH 21")
  })
})

test("a 300 Kč transfer for a 1 200 Kč payment gets a document for the items staff names, and the rest charged after it gets its own without naming anything", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addTaxRate(page, "en", { name: "Reduced rate", rate: "12" })
  for (const [name, price, taxRateName] of [
    ["Pizza", "250", "Standard rate"],
    ["Pivo", "60", "Standard rate"],
    ["Tiramisu", "200", "Reduced rate"],
  ] as const) {
    await addCatalogItem(page, "en", { name, price, taxRateName })
  }
  await setUpDocuments(page, { vatPayer: true, switchOn: true })
  let billId: string | null = null

  await test.step("charge 2× Pizza, 5× Pivo and 2× Tiramisu, and claim a transfer of 300 Kč for the 1 200 Kč payment by hand", async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    let items = 0
    for (const [name, quantity] of [
      ["Pizza", 2],
      ["Pivo", 5],
      ["Tiramisu", 2],
    ] as const) {
      for (let piece = 0; piece < quantity; piece += 1) {
        await addBrick(page, name).click()
        items += 1
        await expect(itemsOnBill(page, items)).toBeVisible()
      }
    }
    billId = new URL(page.url()).searchParams.get("billId")
    await page
      .getByRole("button", { name: translate("en", "home.pay") })
      .click()
    await page
      .getByRole("button", { name: translate("en", "paymentTip.none") })
      .click()
    await page
      .getByRole("button", {
        name: translate("en", "paymentWait.cashPaid.action"),
      })
      .waitFor()
    await claimTransferByHand(page, 30_000)
    await page
      .getByTestId("payment-paid-panel")
      .getByRole("button", { name: translate("en", "paymentWait.detail") })
      .click()
    await page
      .getByRole("heading", { name: translate("en", "paymentDetail.title") })
      .waitFor()
  })

  await test.step("the payment detail says the payment brought less, and staff names 1× Pizza and 50 Kč of the Tiramisu", async () => {
    const card = documentCard(page)

    await expect(card).toContainText(
      translate("en", "paymentDetail.taxDocument.broughtLess")
    )
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.outsideApp")
    )
    await card
      .getByLabel(nameParam("paymentDetail.taxDocument.items.pieces", "Pizza"))
      .fill("1")
    await card
      .getByLabel(
        nameParam("paymentDetail.taxDocument.items.amount", "Tiramisu")
      )
      .fill("50")
    await card
      .getByRole("button", {
        name: translate("en", "paymentDetail.taxDocument.items.save"),
      })
      .click()
    await page
      .getByRole("alertdialog")
      .getByRole("button", {
        name: translate(
          "en",
          "paymentDetail.taxDocument.items.confirm.confirm"
        ),
      })
      .click()
  })

  await test.step("the document of the 300 Kč lists 1× Pizza and část 50,00 z 400,00 of the Tiramisu, for a goods total of 300,00 Kč", async () => {
    const card = documentCard(page)

    await expect(card).toContainText("Zjednodušený daňový doklad")
    await expect(card).toContainText("1× Pizza")
    await expect(card).toContainText("část 50,00 z 400,00")
    await expect(card).toContainText(/Celkem\s*300,00\sKč/u)
    await expect(card).toContainText(/Platba\s*převodem/u)
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.items.save")
    )
  })

  await test.step("the rest of 900 Kč charged in cash gets a document for 1× Pizza, 5× Pivo and 350,00 of the Tiramisu without naming anything", async () => {
    await gotoPage(page, `/bill?billId=${billId}`, "en", "bill.title")
    await chargeInCashAndOpenThePayment(page)
    const card = documentCard(page)

    await expect(card).toContainText("Zjednodušený daňový doklad")
    await expect(card).toContainText("1× Pizza")
    await expect(card).toContainText("5× Pivo")
    await expect(card).toContainText("část 350,00 z 400,00")
    await expect(card).toContainText(/Celkem\s*900,00\sKč/u)
    await expect(card).not.toContainText(
      translate("en", "paymentDetail.taxDocument.items.save")
    )
  })
})
