import type { Page } from "@playwright/test"
import { addCatalogItem, addTaxRate, startNewBill } from "./support/bill.ts"
import { readKeypadRateNames, setUpDocuments } from "./support/documents.ts"
import { expect, test } from "./support/fixtures.ts"
import { nameParam, translate, translateValue } from "./support/i18n.ts"
import { fillInlineField, pickInlineOption } from "./support/inline-edit.ts"
import {
  gotoPage,
  menuButton,
  waitForLocalWriteToSettle,
} from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import {
  enterAmount,
  getPaymentIdFromUrl,
  markCashPaidAndSettle,
  refundFromPaymentDetail,
} from "./support/payment.ts"

const cake = "Domácí koláč"
const espresso = "Espresso"
const delivery = "Delivery"
const reducedRate = "Reduced rate (12%)"
const food = `${translate("en", "taxRatePrompt.generalItem.food")} (12%)`
const nonAlcoholicDrinks = `${translate("en", "taxRatePrompt.generalItem.nonAlcoholicDrinks")} (12%)`
const alcoholicDrinks = `${translate("en", "taxRatePrompt.generalItem.alcoholicDrinks")} (21%)`

const rateQuestion = (page: Page) => page.getByRole("alertdialog")

const addBrick = (page: Page, name: string) =>
  page.getByRole("button", { name: nameParam("bill.brick.add.aria", name) })

async function gotoHome(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" })
  await menuButton(page, "en").waitFor()
}

const itemsOnBill = (page: Page, count: number) =>
  page
    .getByText(translateValue("en", "bill.itemsCount", count), { exact: true })
    .first()

const tipStep = (page: Page) =>
  page.getByRole("heading", { name: translate("en", "paymentTip.title") })

async function seedCatalogWithAnItemWithoutRate(page: Page): Promise<void> {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Standard rate", rate: "21" })
  await addTaxRate(page, "en", { name: "Reduced rate", rate: "12" })
  await addCatalogItem(page, "en", { name: cake, price: "65" })
  await addCatalogItem(page, "en", {
    name: espresso,
    price: "59",
    taxRateName: "Standard rate",
  })
}

async function readBillIdFromUrl(page: Page): Promise<string> {
  await expect
    .poll(() => new URL(page.url()).searchParams.get("billId"))
    .not.toBeNull()
  return new URL(page.url()).searchParams.get("billId") ?? ""
}

test("a VAT payer that issues documents is asked for the rate of an item without one and of a keypad sale", async ({
  page,
}) => {
  test.slow()
  await seedCatalogWithAnItemWithoutRate(page)
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  let billId = ""

  await test.step("a dismissed question adds nothing, and the next tap asks again", async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    await addBrick(page, cake).click()
    await rateQuestion(page)
      .getByRole("button", { name: translate("en", "taxRatePrompt.cancel") })
      .click()
    await expect(rateQuestion(page)).toHaveCount(0)
    await waitForLocalWriteToSettle(page)
    await expect(itemsOnBill(page, 1)).toHaveCount(0)
  })

  await test.step("an item without a rate asks once, an item with a rate never", async () => {
    await addBrick(page, cake).click()
    await expect(rateQuestion(page)).toContainText(
      translate("en", "taxRatePrompt.line.title")
    )
    await rateQuestion(page).getByRole("button", { name: reducedRate }).click()
    billId = await readBillIdFromUrl(page)
    await expect(itemsOnBill(page, 1)).toBeVisible()

    await addBrick(page, cake).click()
    await expect(itemsOnBill(page, 2)).toBeVisible()
    await addBrick(page, espresso).click()
    await expect(itemsOnBill(page, 3)).toBeVisible()
    await expect(rateQuestion(page)).toHaveCount(0)
  })

  await test.step("a tip chosen on the tip screen asks for no rate", async () => {
    await page
      .getByRole("button", { name: translate("en", "home.pay") })
      .click()
    await tipStep(page).waitFor()
    await page
      .getByRole("button", {
        name: translateValue("en", "settings.tips.percentages.value", 10),
      })
      .click()
    await page
      .getByRole("tab", { name: translate("en", "paymentWait.method.iban") })
      .waitFor()
    await expect(rateQuestion(page)).toHaveCount(0)
  })

  await test.step("both cakes carry the chosen rate, and the catalog item still has none", async () => {
    await gotoPage(page, `/activity/bills/${billId}`, "en", "billDetail.title")
    await expect(
      page.getByText(/Base: \D*116\.07 · VAT: \D*13\.93/)
    ).toBeVisible()
    await expect(
      page.getByText(/Base: \D*48\.76 · VAT: \D*10\.24/)
    ).toBeVisible()

    await gotoPage(page, "/catalog/items", "en", "catalog.items.title")
    await expect(
      page.getByText(translate("en", "catalog.items.withoutTaxRate"))
    ).toHaveCount(1)
  })

  await test.step("a keypad sale asks what was sold, and a dismissed question charges nothing", async () => {
    await gotoHome(page)
    await page
      .getByRole("button", { name: translate("en", "nav.numpad") })
      .click()
    await enterAmount(page, "en", "120")
    await page
      .getByRole("button", { name: translate("en", "home.pay") })
      .click()
    await expect(rateQuestion(page)).toContainText(
      translate("en", "taxRatePrompt.keypad.title")
    )
    await expect(rateQuestion(page).getByRole("button")).toHaveText([
      food,
      nonAlcoholicDrinks,
      alcoholicDrinks,
      translate("en", "taxRatePrompt.cancel"),
    ])
    await rateQuestion(page)
      .getByRole("button", { name: translate("en", "taxRatePrompt.cancel") })
      .click()
    await expect(tipStep(page)).toHaveCount(0)
  })

  await test.step("the payment keeps the rate chosen at the keypad, and the keypad's setting stays unset", async () => {
    await page
      .getByRole("button", { name: translate("en", "home.pay") })
      .click()
    await rateQuestion(page).getByRole("button", { name: food }).click()
    await tipStep(page).waitFor()
    await page
      .getByRole("button", { name: translate("en", "paymentTip.none") })
      .click()
    await page
      .getByRole("tab", { name: translate("en", "paymentWait.method.iban") })
      .waitFor()

    await expect(
      readKeypadRateNames(page, getPaymentIdFromUrl(page))
    ).resolves.toEqual({ payment: "Reduced rate", setting: null })
  })

  await test.step("with a keypad rate set the keypad still asks what was sold, by the names set for a rate", async () => {
    await gotoPage(page, "/settings/tax-rates", "en", "settings.taxRates.title")
    await pickInlineOption(
      page,
      "settings.taxRates.keypad.label",
      /Standard rate/
    )
    await fillInlineField(
      page,
      page.getByRole("textbox", { name: reducedRate }),
      "Káva, Dort"
    )
    await gotoHome(page)
    await page
      .getByRole("button", { name: translate("en", "nav.numpad") })
      .click()
    await enterAmount(page, "en", "120")
    await page
      .getByRole("button", { name: translate("en", "home.pay") })
      .click()
    await expect(rateQuestion(page).getByRole("button")).toHaveText([
      "Káva (12%)",
      "Dort (12%)",
      alcoholicDrinks,
      translate("en", "taxRatePrompt.cancel"),
    ])
    await rateQuestion(page)
      .getByRole("button", { name: alcoholicDrinks })
      .click()
    await tipStep(page).waitFor()
  })

  await test.step("the sale's item is refunded as an item, and the refund's corrective document lists it", async () => {
    await page
      .getByRole("button", { name: translate("en", "paymentTip.none") })
      .click()
    await markCashPaidAndSettle(page, "en")
    await page
      .getByTestId("payment-paid-panel")
      .getByRole("button", { name: translate("en", "paymentWait.detail") })
      .click()
    await refundFromPaymentDetail(page, "en", { items: ["Alkoholické nápoje"] })
    await page.getByTestId("payment-detail-refund").click()

    await expect(page.getByTestId("refund-detail-document")).toContainText(
      /Alkoholické nápoje[\s\S]*-120,00/u
    )
  })
})

test("the item form refuses an item without a rate and the catalog marks an older one, which still takes a new name", async ({
  page,
}) => {
  test.slow()
  await seedCatalogWithAnItemWithoutRate(page)
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  await test.step("the catalog marks the one item without a rate", async () => {
    await gotoPage(page, "/catalog/items", "en", "catalog.items.title")
    await expect(
      page.getByText(translate("en", "catalog.items.withoutTaxRate"))
    ).toHaveCount(1)
  })

  await test.step("a new item without a rate is not saved", async () => {
    await page
      .getByRole("button", { name: translate("en", "catalog.items.add") })
      .click()
    await page
      .getByRole("textbox", {
        name: translate("en", "catalog.items.form.name.label"),
        exact: true,
      })
      .fill("Limonáda")
    await page
      .getByRole("textbox", {
        name: translate("en", "catalog.items.form.price.label"),
      })
      .fill("45")
    await page
      .getByRole("combobox", {
        name: translate("en", "catalog.items.form.taxRate.label"),
      })
      .click()
    await page
      .getByRole("option", {
        name: translate("en", "catalog.items.form.taxRate.none"),
      })
      .click()
    await page
      .getByRole("button", {
        name: translate("en", "catalog.items.form.save.create"),
      })
      .click()
    await expect(
      page.getByText(translate("en", "catalog.items.form.price.withoutTaxRate"))
    ).toBeVisible()
  })

  await test.step("the older item without a rate still takes a new name", async () => {
    await gotoPage(page, "/catalog/items", "en", "catalog.items.title")
    await page.getByRole("link", { name: new RegExp(cake) }).click()
    await fillInlineField(
      page,
      page.getByRole("textbox", {
        name: translate("en", "catalog.items.form.name.label"),
        exact: true,
      }),
      "Koláč dne"
    )
    await gotoPage(page, "/catalog/items", "en", "catalog.items.title")
    await expect(page.getByText("Koláč dne")).toBeVisible()
    await expect(
      page.getByText(translate("en", "catalog.items.withoutTaxRate"))
    ).toHaveCount(1)
  })
})

test("a VAT payer with documents off and a non-payer that issues documents are not asked", async ({
  page,
}) => {
  test.slow()
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addCatalogItem(page, "en", { name: cake, price: "65" })

  const addCakeUnasked = async () => {
    await gotoHome(page)
    await startNewBill(page, "en")
    await addBrick(page, cake).click()
    await expect(itemsOnBill(page, 1)).toBeVisible()
    await expect(rateQuestion(page)).toHaveCount(0)
  }

  await test.step("a VAT payer whose documents switch is off", async () => {
    await setUpDocuments(page, { vatPayer: true, switchOn: false })
    await addCakeUnasked()
  })

  await test.step("a non-payer that issues documents", async () => {
    await setUpDocuments(page, { vatPayer: false, switchOn: true })
    await addCakeUnasked()
  })
})

test("a VAT payer with documents off is asked for the rate of a price typed as zero", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addTaxRate(page, "en", { name: "Reduced rate", rate: "12" })
  await addCatalogItem(page, "en", {
    name: delivery,
    price: "",
    customPrice: true,
  })
  await setUpDocuments(page, { vatPayer: true, switchOn: false })
  await gotoHome(page)
  await startNewBill(page, "en")

  const dialog = page.getByRole("dialog", { name: delivery })
  const sellDeliveryAt = async (price: string) => {
    await addBrick(page, delivery).click()
    await dialog.getByRole("textbox").fill(price)
    await dialog
      .getByRole("button", {
        name: translate("en", "bill.brick.quantity.confirm"),
      })
      .click()
  }

  await test.step("a typed 850 goes on the bill without a question", async () => {
    await sellDeliveryAt("850")
    await expect(itemsOnBill(page, 1)).toBeVisible()
  })

  await test.step("a typed 0 asks for the rate first", async () => {
    await sellDeliveryAt("0")
    await rateQuestion(page).getByRole("button", { name: reducedRate }).click()
    await expect(itemsOnBill(page, 2)).toBeVisible()
  })
})

test("an account that asks and has no rate is told to add one, and sells nothing without it", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await addCatalogItem(page, "en", { name: cake, price: "65" })
  await setUpDocuments(page, { vatPayer: true, switchOn: true })

  await gotoHome(page)
  await startNewBill(page, "en")
  await addBrick(page, cake).click()

  await expect(rateQuestion(page)).toContainText(
    translate("en", "taxRatePrompt.noRates")
  )
  await expect(rateQuestion(page).getByRole("button")).toHaveCount(1)
  await rateQuestion(page)
    .getByRole("button", { name: translate("en", "taxRatePrompt.cancel") })
    .click()
  await waitForLocalWriteToSettle(page)
  await expect(itemsOnBill(page, 1)).toHaveCount(0)
})
