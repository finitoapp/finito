import { switchTipsOff } from "./support/bill.ts"
import { expect, test } from "./support/fixtures.ts"
import { translate } from "./support/i18n.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import {
  createPayment,
  getPaymentIdFromUrl,
  markIbanPaid,
  openPaidPayment,
  openReceivedMore,
  prepareIbanPayment,
} from "./support/payment.ts"

test("pay with IBAN: renders a scannable bank QR in either format, then simulate the incoming payment", async ({
  seededPage: page,
}) => {
  await test.step("create a payment", () => createPayment(page, "en"))

  const qrButton = page.getByRole("button", {
    name: translate("en", "paymentWait.copyQr"),
  })

  await test.step("switch to the IBAN tab and verify the bank QR renders", async () => {
    await page
      .getByRole("tab", { name: translate("en", "paymentWait.method.iban") })
      .click()
    await expect(qrButton).toBeEnabled()
    await expect(qrButton.locator("svg")).toBeVisible()
  })

  await test.step("switch QR formats", async () => {
    const payBySquareFormat = page.getByRole("button", {
      name: translate("en", "paymentWait.qrFormat.payBySquare1_0_0"),
    })
    await payBySquareFormat.click()
    await expect(payBySquareFormat).toHaveAttribute("aria-pressed", "true")
    await expect(qrButton.locator("svg")).toBeVisible()
  })

  await test.step("simulate the incoming bank payment", () =>
    markIbanPaid(page, "en"))

  await test.step("verify the paid confirmation is shown", async () => {
    await expect(
      page
        .getByTestId("payment-paid-panel")
        .getByText(translate("en", "paymentWait.paid"))
    ).toBeVisible()
  })
})

test("pay with IBAN: bank details stay hidden until toggled, show the IBAN grouped in fours, and let the IBAN/VS be copied and the transfer confirmed manually", async ({
  seededPage: page,
}) => {
  // navigator.clipboard.writeText() otherwise silently hangs in Chromium
  // without an explicit permission grant, and the copy buttons' toasts never
  // fire either way.
  await page.context().grantPermissions(["clipboard-write"])

  const detailsToggle = page.getByRole("button", {
    name: translate("en", "paymentWait.ibanDetails.show"),
  })
  const ibanCopyButton = page.getByRole("button", {
    name: translate("en", "paymentWait.ibanDetails.iban.copy"),
  })

  await test.step("create a payment and switch to the IBAN tab", async () => {
    await createPayment(page, "en")
    await page
      .getByRole("tab", { name: translate("en", "paymentWait.method.iban") })
      .click()
    await page
      .getByRole("button", { name: translate("en", "paymentWait.copyQr") })
      .locator("svg.size-full")
      .waitFor()
  })

  await test.step("bank details are hidden until the toggle is pressed", async () => {
    await expect(ibanCopyButton).not.toBeVisible()
    await expect(detailsToggle).toHaveAttribute("aria-pressed", "false")
    await detailsToggle.click()
    await expect(ibanCopyButton).toBeVisible()
  })

  await test.step("the IBAN is shown grouped in fours", async () => {
    await expect(page.getByText("CZ65 0800 0000 1920 0014 5399")).toBeVisible()
  })

  await test.step("the IBAN can be copied (in full, not the grouped display)", async () => {
    await ibanCopyButton.click()
    await expect(
      page.getByText(translate("en", "paymentWait.ibanDetails.iban.copied"))
    ).toBeVisible()
  })

  await test.step("the variable symbol can be copied", async () => {
    await page
      .getByRole("button", {
        name: translate("en", "paymentWait.ibanDetails.variableSymbol.copy"),
      })
      .click()
    await expect(
      page.getByText(
        translate("en", "paymentWait.ibanDetails.variableSymbol.copied")
      )
    ).toBeVisible()
  })

  await test.step("toggling again hides the bank details", async () => {
    const hideToggle = page.getByRole("button", {
      name: translate("en", "paymentWait.ibanDetails.hide"),
    })
    await hideToggle.click()
    await expect(ibanCopyButton).not.toBeVisible()
  })

  await test.step("manually confirm the transfer was received", async () => {
    await page
      .getByRole("button", {
        name: translate("en", "paymentWait.ibanPaid.action"),
      })
      .click()
    await expect(
      page
        .getByTestId("payment-paid-panel")
        .getByText(translate("en", "paymentWait.paid"))
    ).toBeVisible()
  })
})

test("pay with IBAN: a larger transfer is confirmed with its extra as the tip", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })

  await test.step("switch tips off", async () => {
    await switchTipsOff(page, "en")
    await page.goto("/", { waitUntil: "domcontentloaded" })
  })

  await createPayment(page, "en", "750")
  await prepareIbanPayment(page, "en")
  const paymentId = getPaymentIdFromUrl(page)
  const { amount, tip, confirm } = await openReceivedMore(
    page,
    "en",
    "transfer"
  )

  await test.step("less than the charge is refused", async () => {
    await amount.fill("700")
    await expect(
      page.getByText(
        translate("en", "paymentWait.received.tooLow").replace(
          "{amount}",
          "CZK 750.00"
        )
      )
    ).toBeVisible()
    await expect(confirm).toBeDisabled()
  })

  await test.step("an unusually large tip is asked about", async () => {
    await amount.fill("8000")
    await confirm.click()
    await page
      .getByRole("button", {
        name: translate("en", "paymentTip.staff.confirm.cancel"),
      })
      .click()
    await expect(amount).toHaveValue("8000")
  })

  await test.step("the tip is named and recorded", async () => {
    await amount.fill("800")
    await expect(tip).toContainText("CZK 50.00")
    await confirm.click()
    await openPaidPayment(page, "en", paymentId)
    await expect(page.getByText("CZK 800.00").first()).toBeVisible()
    await expect(page.getByText("CZK 50.00").first()).toBeVisible()
  })
})

test("pay with IBAN: an unusually large tip staff insist on is recorded", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await createPayment(page, "en", "750")
  await prepareIbanPayment(page, "en")
  const paymentId = getPaymentIdFromUrl(page)

  await test.step("a tip of 250 is asked about and agreed to", async () => {
    const { amount, confirm, agreeToLargeTip } = await openReceivedMore(
      page,
      "en",
      "transfer"
    )
    await amount.fill("1000")
    await confirm.click()
    await agreeToLargeTip.click()
  })

  await test.step("the tip of 250 is recorded", async () => {
    await openPaidPayment(page, "en", paymentId)
    await expect(page.getByText("CZK 1,000.00").first()).toBeVisible()
    await expect(
      page.getByText(
        translate("en", "paymentDetail.tipIncluded").replace(
          "{amount}",
          "CZK 250.00"
        )
      )
    ).toBeVisible()
  })
})
