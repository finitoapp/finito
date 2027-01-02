import {
  type ReceivedMoneyMethod,
  receivedMoneyKeys,
} from "@payky/app-shared/received-amount"
import type { Locator, Page } from "@playwright/test"
import { addCatalogItem, switchTipsOff } from "./support/bill.ts"
import { expect, test } from "./support/fixtures.ts"
import { translate } from "./support/i18n.ts"
import { gotoPage, waitForLocalWriteToSettle } from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import {
  createPayment,
  expirePayment,
  getPaymentIdFromUrl,
  openPaidPayment,
  openReceivedMore,
  paidPanel,
  receivedMoreButton,
  startBillAndBeginCashPayment,
} from "./support/payment.ts"

const tabKeys = {
  cash: "paymentWait.method.cash",
  transfer: "paymentWait.method.iban",
} as const satisfies Record<ReceivedMoneyMethod, string>

const methods = ["cash", "transfer"] as const

const receivedButton = (page: Page, method: ReceivedMoneyMethod) =>
  page.getByRole("button", {
    name: translate("en", receivedMoneyKeys[method].received),
  })

async function openMethod(page: Page, method: ReceivedMoneyMethod) {
  await page
    .getByRole("tab", { name: translate("en", tabKeys[method]) })
    .click()
  await expect(receivedButton(page, method)).toBeEnabled()
}

const cancelButton = (page: Page) =>
  page.getByRole("button", { name: translate("en", "paymentWait.cancel") })

async function pressInARow(first: Locator, second: Locator) {
  await first.evaluate(
    async (firstButton: HTMLElement, secondButton) => {
      const firstIsOff = new Promise((resolve) => {
        new MutationObserver(resolve).observe(firstButton, {
          attributeFilter: ["disabled"],
        })
      })
      firstButton.click()
      await firstIsOff
      if (secondButton instanceof HTMLElement) secondButton.click()
    },
    await second.elementHandle()
  )
}

const paymentStatus = (page: Page, status: "paid" | "canceled") =>
  page.getByText(translate("en", `payment.status.${status}`), { exact: true })

const canceledButPaid = (page: Page) =>
  page.getByText(translate("en", "paymentDetail.collision.title"))

const tipIncluded = (page: Page, amount: string) =>
  page.getByText(
    translate("en", "paymentDetail.tipIncluded").replace("{amount}", amount)
  )

const amountOtherThan750 = /CZK\s(?!750\.00)/u

test.beforeEach(async ({ page }) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
})

for (const method of methods) {
  test(`${method}: 800 for a bill of 750 is a tip of 50 with tips switched off`, async ({
    page,
  }) => {
    await switchTipsOff(page, "en")
    await addCatalogItem(page, "en", { name: "Coffee", price: "750" })
    const billId = await startBillAndBeginCashPayment(page, "en")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)

    await test.step("the tip is named before it is confirmed", async () => {
      const { amount, tip, confirm } = await openReceivedMore(
        page,
        "en",
        method
      )
      await expect(tip).toContainText("CZK 0.00")
      await expect(confirm).toBeDisabled()
      await amount.fill("800")
      await expect(tip).toContainText("CZK 50.00")
      await confirm.click()
    })

    await test.step("the payment carries the tip", async () => {
      await openPaidPayment(page, "en", paymentId)
      await expect(page.getByText("CZK 800.00").first()).toBeVisible()
      await expect(tipIncluded(page, "CZK 50.00")).toBeVisible()
    })

    await test.step("the bill is paid, not overpaid", async () => {
      await gotoPage(
        page,
        `/activity/bills/${billId}`,
        "en",
        "billDetail.title"
      )
      await expect(
        page.getByText(translate("en", "bill.status.closed"), { exact: true })
      ).toBeVisible()
      await expect(
        page.getByRole("link", { name: translate("en", "payment.status.paid") })
      ).toBeVisible()
      await expect(
        page.getByText(
          translate("en", "paymentDetail.bill.coverage.overpaid.title")
        )
      ).toHaveCount(0)
    })
  })

  test(`${method}: 1000 typed for 750 is asked about and corrected to 800`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)
    const { amount, tip, confirm } = await openReceivedMore(page, "en", method)

    await test.step("a tip of 250 is asked about before anything is recorded", async () => {
      await amount.fill("1000")
      await confirm.click()
      const question = page.getByRole("alertdialog")
      await expect(question).toContainText("CZK 250.00")
      await expect(paidPanel(page)).toHaveCount(0)
      await question
        .getByRole("button", {
          name: translate("en", "paymentTip.staff.confirm.cancel"),
        })
        .click()
    })

    await test.step("the amount is still there and typing replaces it", async () => {
      await expect(amount).toHaveValue("1000")
      await amount.blur()
      await amount.click()
      await page.keyboard.type("800")
      await expect(amount).toHaveValue("800")
      await expect(tip).toContainText("CZK 50.00")
    })

    await test.step("a usual tip is recorded without a question", async () => {
      await confirm.click()
      await openPaidPayment(page, "en", paymentId)
      await expect(page.getByText("CZK 800.00").first()).toBeVisible()
      await expect(tipIncluded(page, "CZK 50.00")).toBeVisible()
    })
  })

  test(`${method}: agreeing to a tip after the payment was settled records nothing`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)
    const { amount, confirm, agreeToLargeTip } = await openReceivedMore(
      page,
      "en",
      method
    )
    await amount.fill("1000")
    await confirm.click()
    await expect(agreeToLargeTip).toBeVisible()

    await test.step("the other method settles the payment in another tab", async () => {
      const otherMethod = method === "cash" ? "transfer" : "cash"
      const otherTab = await page.context().newPage()
      await otherTab.goto(page.url(), { waitUntil: "domcontentloaded" })
      await openMethod(otherTab, otherMethod)
      await receivedButton(otherTab, otherMethod).click()
      await expect(paidPanel(otherTab)).toBeVisible()
      await waitForLocalWriteToSettle(otherTab)
      await page.bringToFront()
      await expect(paidPanel(page)).toHaveCount(1)
    })

    await test.step("agreeing now records nothing", async () => {
      await agreeToLargeTip.click()
      await expect(agreeToLargeTip).toHaveCount(0)
      await openPaidPayment(page, "en", paymentId)
      await expect(page.getByText("CZK 750.00").first()).toBeVisible()
      await expect(page.getByText(amountOtherThan750)).toHaveCount(0)
    })
  })

  test(`${method}: a dialog closed with 800 typed leaves one press recording 750`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)
    await expect(page.getByRole("textbox")).toHaveCount(0)

    await test.step("the dialog is closed and opens empty again", async () => {
      const { amount, tip } = await openReceivedMore(page, "en", method)
      await amount.fill("800")
      await page.keyboard.press("Escape")
      await expect(amount).toHaveCount(0)
      await openReceivedMore(page, "en", method)
      await expect(amount).toHaveValue("")
      await expect(tip).toContainText("CZK 0.00")
      await page.keyboard.press("Escape")
      await expect(amount).toHaveCount(0)
    })

    await test.step("one press records 750", async () => {
      await receivedButton(page, method).click()
      await openPaidPayment(page, "en", paymentId)
      await expect(page.getByText("CZK 750.00").first()).toBeVisible()
      await expect(page.getByText(amountOtherThan750)).toHaveCount(0)
    })
  })

  test(`${method}: money for a payment that has expired is still recorded`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    await openMethod(page, method)
    await test.step("the payment expires", () => expirePayment(page))

    await test.step("the money is still recorded", async () => {
      await receivedButton(page, method).click()
      await expect(paidPanel(page)).toBeVisible()
    })
  })

  test(`${method}: cancel pressed while the money is being recorded does nothing`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)

    await test.step("cancel is pressed right after the confirming button", async () => {
      await pressInARow(receivedButton(page, method), cancelButton(page))
    })

    await test.step("the payment is paid and not canceled", async () => {
      await openPaidPayment(page, "en", paymentId)
      await expect(paymentStatus(page, "paid")).toBeVisible()
      await expect(canceledButPaid(page)).toHaveCount(0)
    })
  })

  test(`${method}: confirming pressed while the payment is being canceled does nothing`, async ({
    page,
  }) => {
    await createPayment(page, "en", "750")
    const paymentId = getPaymentIdFromUrl(page)
    await openMethod(page, method)

    await test.step("the confirming button is pressed right after cancel", async () => {
      await pressInARow(cancelButton(page), receivedButton(page, method))
    })

    await test.step("the payment is canceled and holds no money", async () => {
      await expect(page).toHaveURL("/")
      await waitForLocalWriteToSettle(page)
      await gotoPage(
        page,
        `/activity/${paymentId}`,
        "en",
        "paymentDetail.title"
      )
      await expect(paymentStatus(page, "canceled")).toBeVisible()
      await expect(canceledButPaid(page)).toHaveCount(0)
    })
  })
}

test("cash names the rounded amount only when it differs from the charge", async ({
  page,
}) => {
  const roundedNote = (exactAmount: string) =>
    translate("en", "paymentWait.cashPaid.rounded").replace(
      "{amount}",
      exactAmount
    )

  await test.step("78.90 is named as 79.00 with the note", async () => {
    await createPayment(page, "en", "78.9")
    await openMethod(page, "cash")
    await expect(page.getByText("CZK 79.00")).toBeVisible()
    await expect(page.getByText(roundedNote("CZK 78.90"))).toBeVisible()
  })

  await test.step("750.00 is named once without the note", async () => {
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await createPayment(page, "en", "750")
    await openMethod(page, "cash")
    await expect(
      page.getByText(translate("en", "paymentWait.cashPaid.prompt"))
    ).toBeVisible()
    await expect(page.getByText("CZK 750.00")).toHaveCount(1)
    await expect(page.getByText(roundedNote("CZK 750.00"))).toHaveCount(0)
  })
})

test("the three buttons keep their place when the method is switched", async ({
  page,
}) => {
  const boxes = {
    cash: page.getByTestId("payment-method-box"),
    transfer: page.getByRole("button", {
      name: translate("en", "paymentWait.copyQr"),
    }),
  }
  const actionsOf = (method: ReceivedMoneyMethod) => [
    receivedButton(page, method),
    receivedMoreButton(page, "en", method),
    cancelButton(page),
  ]
  const placesOf = (locators: ReadonlyArray<Locator>) =>
    Promise.all(locators.map((locator) => locator.boundingBox()))

  await createPayment(page, "en", "750")
  for (const [width, height] of [
    [360, 740],
    [375, 760],
    [1280, 860],
  ] as const) {
    await page.setViewportSize({ width, height })
    await openMethod(page, "cash")
    const cashPlaces = await placesOf(actionsOf("cash"))

    for (const method of methods) {
      await test.step(`${method} in a window of ${width} x ${height}`, async () => {
        await openMethod(page, method)
        await expect.poll(() => placesOf(actionsOf(method))).toEqual(cashPlaces)
        const [box] = await placesOf([boxes[method]])
        for (const place of cashPlaces) {
          expect(place).toMatchObject({
            x: box?.x,
            width: box?.width,
            height: cashPlaces[0]?.height,
          })
        }
        for (const inView of [boxes[method], ...actionsOf(method)]) {
          await expect(inView).toBeInViewport({ ratio: 1 })
        }
      })
    }
  }
})
