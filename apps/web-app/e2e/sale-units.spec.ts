import type { Page } from "@playwright/test"
import {
  addCatalogItem,
  startNewBill,
  typeHardwareScan,
} from "./support/bill.ts"
import { expect, test } from "./support/fixtures.ts"
import { nameParam, translate } from "./support/i18n.ts"
import { waitForLocalWriteToSettle } from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import {
  chargeInCashAndOpenThePayment,
  openRefundScreen,
  pickRefundChoice,
  refundConfirmButton,
} from "./support/payment.ts"

test.beforeEach(({ page }) =>
  seedOnboarding(page, "en", { fiatCurrency: "CZK" })
)

const tapItem = (page: Page, name: string) =>
  page
    .getByRole("button", { name: nameParam("bill.brick.add.aria", name) })
    .click()

const saleDialog = (page: Page, name: string) => {
  const dialog = page.getByRole("dialog", { name })
  return {
    dialog,
    soldName: dialog.getByRole("textbox", {
      name: translate("en", "catalog.items.form.name.label"),
      exact: true,
    }),
    price: dialog
      .getByRole("textbox", {
        name: translate("en", "bill.sale.price.label").replace("{unit}", ""),
      })
      .or(
        dialog.getByRole("textbox", {
          name: translate("en", "catalog.items.form.discount.label"),
        })
      ),
    quantity: dialog.getByRole("textbox", {
      name: translate("en", "bill.brick.quantity.input.aria"),
    }),
    add: dialog.getByRole("button", {
      name: translate("en", "bill.brick.quantity.confirm"),
    }),
    cancel: dialog.getByRole("button", {
      name: translate("en", "bill.brick.quantity.cancel"),
    }),
  }
}

const openSummary = async (page: Page) => {
  await page.getByTestId("bill-summary-trigger").click()
  return page.getByTestId("bill-summary-panel")
}

test("a tap adds the item's quantity or asks for one", async ({ page }) => {
  await test.step("set up cement, screws and gravel", async () => {
    await addCatalogItem(page, "en", {
      name: "Cement",
      price: "6.40",
      unit: "KGM",
      unitQuantity: "25",
    })
    await addCatalogItem(page, "en", {
      name: "Screws",
      price: "1.20",
      customUnitQuantity: true,
    })
    await addCatalogItem(page, "en", {
      name: "Gravel",
      price: "390",
      unit: "TNE",
      customUnitQuantity: true,
    })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await startNewBill(page, "en")
  })

  await test.step("a bag of cement goes on at once", async () => {
    await tapItem(page, "Cement")
    await expect(page.getByTestId("bill-summary-trigger")).toContainText(
      "CZK 160.00"
    )
  })

  await test.step("screws ask for a whole number of pieces; a scan into the dialog sells nothing", async () => {
    await tapItem(page, "Screws")
    const { dialog, quantity, price, add } = saleDialog(page, "Screws")
    await expect(price).toHaveCount(0)
    await expect(quantity).toHaveValue("")
    await expect(add).toBeDisabled()
    await quantity.fill("2.5")
    await expect(quantity).toHaveValue("")
    await typeHardwareScan(page, "8594001234567")
    await expect(quantity).toHaveValue("8594001234567")
    await expect(dialog).toBeVisible()
    await quantity.fill("250")
    await expect(dialog).toContainText("CZK 300.00")
    await add.click()
    await expect(dialog).not.toBeVisible()
  })

  await test.step("gravel takes a decimal comma, but no fourth decimal", async () => {
    await tapItem(page, "Gravel")
    const { dialog, quantity, add } = saleDialog(page, "Gravel")
    await quantity.fill("1,2345")
    await expect(dialog).toContainText(
      translate("en", "quantity.error.decimals")
    )
    await expect(add).toBeDisabled()
    await quantity.fill("2,35")
    await expect(dialog).toContainText("CZK 916.50")
    await add.click()
    await expect(dialog).not.toBeVisible()
  })

  await test.step("the bill holds each in its unit", async () => {
    const summary = await openSummary(page)
    for (const line of [
      "25 kg × CZK 6.40",
      "250 × CZK 1.20",
      "2.35 t × CZK 390.00",
    ]) {
      await expect(summary).toContainText(line)
    }
  })
})

test("the till asks for the price, alone or with the quantity", async ({
  page,
}) => {
  await test.step("set up a delivery without a price and soil with one", async () => {
    await addCatalogItem(page, "en", {
      name: "Delivery",
      price: "",
      customPrice: true,
    })
    await addCatalogItem(page, "en", {
      name: "Soil",
      price: "150",
      unit: "TNE",
      unitQuantity: "3",
      customPrice: true,
      customUnitQuantity: true,
    })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await startNewBill(page, "en")
  })

  await test.step("closing the dialog of a delivery adds nothing", async () => {
    await tapItem(page, "Delivery")
    const { dialog, price, quantity, add, cancel } = saleDialog(
      page,
      "Delivery"
    )
    await expect(quantity).toHaveCount(0)
    await expect(price).toHaveValue("")
    await expect(add).toBeDisabled()
    await price.fill("999")
    await cancel.click()
    await expect(dialog).not.toBeVisible()
  })

  await test.step("two deliveries at two prices", async () => {
    for (const typed of ["850", "900"]) {
      await tapItem(page, "Delivery")
      const { dialog, price, add } = saleDialog(page, "Delivery")
      await expect(price).toHaveValue("")
      await price.fill(typed)
      await add.click()
      await expect(dialog).not.toBeVisible()
    }
  })

  await test.step("soil asks for both, prefilled, and keeps its stored price", async () => {
    await tapItem(page, "Soil")
    const { dialog, price, quantity, add, cancel } = saleDialog(page, "Soil")
    await expect(price).toHaveValue("150")
    await expect(quantity).toHaveValue("3")
    await price.fill("180")
    await quantity.fill("3.2")
    await expect(dialog).toContainText("CZK 576.00")
    await add.click()
    await expect(dialog).not.toBeVisible()

    await tapItem(page, "Soil")
    await expect(price).toHaveValue("150")
    await cancel.click()
  })

  await test.step("the bill holds a line per price, and plus repeats it", async () => {
    const summary = await openSummary(page)
    await expect(summary.getByText("Delivery")).toHaveCount(2)
    await expect(summary).toContainText("3.2 t × CZK 180.00")
    await summary
      .getByRole("button", {
        name: nameParam("bill.summary.increment.aria", "Delivery"),
      })
      .first()
      .click()
    await expect(summary).toContainText("CZK 1,700.00")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })
})

test("a discount with a custom price is typed without a sign", async ({
  page,
}) => {
  await test.step("a coffee and a discount of 50", async () => {
    await addCatalogItem(page, "en", { name: "Coffee", price: "200" })
    await addCatalogItem(page, "en", {
      name: "Loyalty",
      price: "50",
      discount: true,
      customPrice: true,
    })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await startNewBill(page, "en")
    await tapItem(page, "Coffee")
  })

  await test.step("80 typed at the sale comes off the bill", async () => {
    await tapItem(page, "Loyalty")
    const { dialog, price, add } = saleDialog(page, "Loyalty")
    await expect(price).toHaveValue("50")
    await price.fill("0")
    await expect(add).toBeDisabled()
    await price.fill("80")
    await add.click()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByTestId("bill-summary-trigger")).toContainText(
      "CZK 120.00"
    )
  })
})

test("the till asks for the name, and each job is a line of its own", async ({
  page,
}) => {
  const repair = "Repair by job sheet no."

  await test.step("set up a repair with a fixed price", async () => {
    await addCatalogItem(page, "en", {
      name: repair,
      price: "2500",
      customName: true,
    })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await startNewBill(page, "en")
  })

  await test.step("staff types only the number after the name", async () => {
    await tapItem(page, repair)
    const { dialog, soldName, price, quantity, add } = saleDialog(page, repair)
    await expect(soldName).toBeFocused()
    await expect(price).toHaveCount(0)
    await expect(quantity).toHaveCount(0)
    await page.keyboard.type("2026-0123")
    await expect(soldName).toHaveValue(`${repair} 2026-0123`)
    await add.click()
    await expect(dialog).not.toBeVisible()
  })

  await test.step("an empty name sells nothing, and a scan into it only types", async () => {
    await tapItem(page, repair)
    const { dialog, soldName, add } = saleDialog(page, repair)
    await expect(soldName).toHaveValue(`${repair} `)
    await soldName.fill("  ")
    await expect(add).toBeDisabled()
    await typeHardwareScan(page, "8594001234567")
    await expect(soldName).toHaveValue("  8594001234567")
    await expect(dialog).toBeVisible()
    await soldName.fill(`${repair} 2026-0124`)
    await add.click()
    await expect(dialog).not.toBeVisible()
  })

  await test.step("the bill and the refund name both jobs", async () => {
    const jobs = [`${repair} 2026-0123`, `${repair} 2026-0124`]
    const summary = await openSummary(page)
    for (const job of jobs) await expect(summary.getByText(job)).toBeVisible()
    await page.keyboard.press("Escape")
    await chargeInCashAndOpenThePayment(page, "en")
    await openRefundScreen(page, "en")
    await pickRefundChoice(page, "en", "part")
    await page
      .getByRole("button", {
        name: translate("en", "refund.dialog.mode.items"),
      })
      .click()
    for (const job of jobs) {
      await expect(page.getByText(job, { exact: true })).toBeVisible()
    }
  })
})

test("2.35 t is split, paid and refunded in part", async ({ page }) => {
  await test.step("sell 2.35 t of gravel", async () => {
    await addCatalogItem(page, "en", {
      name: "Gravel",
      price: "390",
      unit: "TNE",
      customUnitQuantity: true,
    })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await startNewBill(page, "en")
    await tapItem(page, "Gravel")
    const { dialog, quantity, add } = saleDialog(page, "Gravel")
    await quantity.fill("2.35")
    await add.click()
    await expect(dialog).not.toBeVisible()
  })

  const quantityOfGravel = page.getByRole("textbox", {
    name: nameParam("quantity.field.aria", "Gravel"),
  })

  await test.step("split 1.1 t off to a bill of its own", async () => {
    await page
      .getByRole("button", { name: translate("en", "bill.split.button.aria") })
      .click()
    await quantityOfGravel.fill("1.1")
    await page
      .getByRole("button", {
        name: translate("en", "bill.split.confirm"),
        exact: true,
      })
      .click()
    await expect(page.getByTestId("bill-summary-trigger")).toContainText(
      "CZK 429.00"
    )
    await waitForLocalWriteToSettle(page)
  })

  await test.step("pay it in cash", () =>
    chargeInCashAndOpenThePayment(page, "en"))

  await test.step("give 0.35 t back", async () => {
    await openRefundScreen(page, "en")
    await pickRefundChoice(page, "en", "part")
    await page
      .getByRole("button", {
        name: translate("en", "refund.dialog.mode.items"),
      })
      .click()
    await quantityOfGravel.fill("0.35")
    await expect(refundConfirmButton(page)).toContainText("CZK 136.50")
    await refundConfirmButton(page).click()
    await expect(page.getByTestId("payment-detail-refund")).toHaveCount(1)
  })
})
