import { expect, test } from "./support/fixtures.ts"
import { translate } from "./support/i18n.ts"
import { seedOnboarding } from "./support/onboarding.ts"
import {
  createPayment,
  markSparkPaid,
  prepareSparkPayment,
} from "./support/payment.ts"

test("pay with Spark then simulate the incoming payment", async ({ page }) => {
  // Preparing a real Spark Lightning invoice is a network round trip to the
  // Spark wallet SDK, slower than the other payment methods.
  test.setTimeout(60_000)

  await test.step("onboard with Spark enabled", () =>
    seedOnboarding(page, "en", { spark: true }))

  await test.step("create a payment", () => createPayment(page, "en"))

  await test.step("select the Lightning tab and wait for the invoice", () =>
    prepareSparkPayment(page, "en"))

  await test.step("simulate the incoming Spark payment", () =>
    markSparkPaid(page, "en"))

  await test.step("verify the paid confirmation is shown", async () => {
    await expect(
      page
        .getByTestId("payment-paid-panel")
        .getByText(translate("en", "paymentWait.paid"))
    ).toBeVisible()
  })
})

test("cancel keeps its place for bitcoin", async ({ page }) => {
  await seedOnboarding(page, "en", { spark: true })
  await createPayment(page, "en")
  const cancel = page.getByRole("button", {
    name: translate("en", "paymentWait.cancel"),
  })
  const openMethod = (key: "cash" | "lightning") =>
    page
      .getByRole("tab", { name: translate("en", `paymentWait.method.${key}`) })
      .click()

  for (const [width, height] of [
    [360, 740],
    [1280, 860],
  ] as const) {
    await test.step(`in a window of ${width} x ${height}`, async () => {
      await page.setViewportSize({ width, height })
      await openMethod("cash")
      await expect(
        page.getByRole("button", {
          name: translate("en", "paymentWait.cashPaid.action"),
        })
      ).toBeVisible()
      const place = await cancel.boundingBox()
      await openMethod("lightning")
      await expect(
        page.getByRole("button", {
          name: translate("en", "paymentWait.copyQr"),
        })
      ).toBeVisible()
      await expect.poll(() => cancel.boundingBox()).toEqual(place)
      await expect(cancel).toBeInViewport({ ratio: 1 })
    })
  }
})
