import { expect, test } from "./support/fixtures.ts"
import { translate, translateValue } from "./support/i18n.ts"
import { pickInlineOption } from "./support/inline-edit.ts"
import { gotoPage, reloadPage } from "./support/navigation.ts"

test("configure tip presets", async ({ seededPage: page }) => {
  await test.step("open tips settings", () =>
    gotoPage(page, "/settings/tips", "en", "settings.tips.title"))

  const newPercentageLabel = translateValue(
    "en",
    "settings.tips.percentages.value",
    25
  )

  await test.step("add a percentage and a fixed amount preset", async () => {
    await page
      .getByRole("textbox", {
        name: translate("en", "settings.tips.percentages.label"),
      })
      .fill("25")
    await page
      .getByRole("button", {
        name: translate("en", "settings.tips.percentages.add"),
      })
      .click()
    await expect(
      page.getByText(newPercentageLabel, { exact: true })
    ).toBeVisible()

    await page
      .getByRole("textbox", {
        name: translate("en", "settings.tips.fixedAmounts.label"),
      })
      .fill("30.00")
    await page
      .getByRole("button", {
        name: translate("en", "settings.tips.fixedAmounts.add"),
      })
      .click()

    await page
      .getByRole("button", { name: translate("en", "settings.tips.save") })
      .click()
    await page.getByText(translate("en", "settings.tips.saved")).waitFor()
  })

  await test.step("verify the new presets persist after reload", async () => {
    await reloadPage(page, "en", "settings.tips.title")
    await expect(
      page.getByText(newPercentageLabel, { exact: true })
    ).toBeVisible()
  })

  await test.step("reset to default presets", async () => {
    await page
      .getByRole("button", { name: translate("en", "settings.tips.reset") })
      .click()
    await expect(
      page.getByText(newPercentageLabel, { exact: true })
    ).toHaveCount(0)
  })
})

test("switch the default fiat currency", async ({ seededPage: page }) => {
  await test.step("open business settings", () =>
    gotoPage(
      page,
      "/settings/legal-entity",
      "en",
      "settings.legalEntity.title"
    ))

  const czk = translate("en", "settings.fiat.czk.title")
  const currencySelect = page.getByRole("combobox", {
    name: translate("en", "settings.legalEntity.currency.label"),
  })

  await test.step("select Czech koruna", () =>
    pickInlineOption(page, "settings.legalEntity.currency.label", czk))

  await test.step("verify the selection persists after reload", async () => {
    await reloadPage(page, "en", "settings.legalEntity.title")
    await expect(currencySelect).toContainText(czk)
  })
})
