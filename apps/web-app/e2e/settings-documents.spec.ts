import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { soleTraderRegisterEntry } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { Page } from "@playwright/test"
import { expect, test } from "./support/fixtures.ts"
import { translate } from "./support/i18n.ts"
import {
  fillInlineField,
  pickInlineOption,
  toggleInlineCheckbox,
  toggleInlineSwitch,
} from "./support/inline-edit.ts"
import { gotoPage, reloadPage } from "./support/navigation.ts"
import { seedOnboarding } from "./support/onboarding.ts"

const field = (page: Page, labelKey: TranslationKey) =>
  page.getByRole("textbox", { name: translate("en", labelKey), exact: true })

const missingValues = (page: Page) =>
  page.getByText(
    translate("en", "settings.documents.missing").replace("{values}", "")
  )

const documentsSwitch = (page: Page) =>
  page.getByRole("switch", {
    name: translate("en", "settings.documents.switch"),
  })

async function openCzechBusiness(page: Page): Promise<void> {
  await gotoPage(
    page,
    "/settings/legal-entity",
    "en",
    "settings.legalEntity.title"
  )
  await pickInlineOption(
    page,
    "settings.legalEntity.country.label",
    translate("en", "country.cz")
  )
}

test("the documents section stays hidden while the experimental feature is off", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await openCzechBusiness(page)

  await expect(
    page.getByRole("checkbox", {
      name: translate("en", "settings.legalEntity.vatPayer.label"),
    })
  ).toBeEnabled()
  await expect(
    page.getByText(translate("en", "settings.documents.title"))
  ).toHaveCount(0)
})

test("the merchant fills the identity, switches documents on and cannot break them while they are on", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK", taxDocuments: true })
  await openCzechBusiness(page)

  await test.step("an empty identity lists every required value and keeps the switch off", async () => {
    await expect(missingValues(page)).toContainText(
      [
        "settings.documents.legalName",
        "settings.documents.seatStreet",
        "settings.documents.seatTown",
        "settings.documents.seatPostalCode",
        "settings.documents.ico",
        "settings.documents.registerEntry",
      ]
        .map((key) => translate("en", key as TranslationKey))
        .join(", ")
    )
    await expect(documentsSwitch(page)).toBeDisabled()
  })

  await test.step("an IČO with a wrong check digit is refused where it is typed", async () => {
    const ico = field(page, "settings.documents.ico")
    await ico.fill("25596642")
    await ico.press("Enter")
    await expect(
      page.getByText(translate("en", "settings.documents.icoInvalid"))
    ).toBeVisible()
    await ico.press("Escape")
  })

  await test.step("the missing values shrink as the identity is filled", async () => {
    await fillInlineField(
      page,
      field(page, "settings.documents.legalName"),
      "Lípa Gastro s.r.o."
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.seatStreet"),
      "Lipová 12"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.seatTown"),
      "Brno"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.seatPostalCode"),
      "602 00"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.ico"),
      "25596641"
    )
    await expect(missingValues(page)).toHaveText(
      translate("en", "settings.documents.missing").replace(
        "{values}",
        translate("en", "settings.documents.registerEntry")
      )
    )

    await page.getByRole("button", { name: soleTraderRegisterEntry }).click()
    await expect(field(page, "settings.documents.registerEntry")).toHaveValue(
      soleTraderRegisterEntry
    )
    await expect(missingValues(page)).toHaveCount(0)
  })

  await test.step("the switch turns on and says from when documents are issued", async () => {
    await expect(
      page.getByText(translate("en", "settings.documents.notIssued"))
    ).toBeVisible()
    await toggleInlineSwitch(page, "settings.documents.switch")
    await expect(
      page.getByText(
        translate("en", "settings.documents.issuedFrom").replace(
          "{moment}.",
          ""
        )
      )
    ).toBeVisible()
  })

  await test.step("becoming a VAT payer without a DIČ is refused while documents are on", async () => {
    const vatPayer = page.getByRole("checkbox", {
      name: translate("en", "settings.legalEntity.vatPayer.label"),
    })
    await vatPayer.click()
    await expect(
      page.getByText(translate("en", "settings.documents.dicMissing"))
    ).toBeVisible()
    await expect(vatPayer).not.toBeChecked()
  })

  await test.step("a DIČ is checked by its form, and with it the account becomes a VAT payer", async () => {
    const dic = field(page, "settings.documents.dic")
    await dic.fill("25596641")
    await dic.press("Enter")
    await expect(
      page.getByText(translate("en", "settings.documents.dicInvalid"))
    ).toBeVisible()
    await dic.press("Escape")
    await fillInlineField(page, dic, "CZ25596641")
    await toggleInlineCheckbox(page, "settings.legalEntity.vatPayer.label")
    await expect(missingValues(page)).toHaveCount(0)
  })

  await test.step("clearing the DIČ is refused while documents are on", async () => {
    const dic = field(page, "settings.documents.dic")
    await dic.fill("")
    await dic.press("Enter")
    await expect(
      page.getByText(translate("en", "settings.documents.switchOffFirst"))
    ).toBeVisible()
    await expect(dic).toHaveValue("CZ25596641")
  })

  await test.step("changing the currency is refused while documents are on", async () => {
    const currency = page.getByRole("combobox", {
      name: translate("en", "settings.legalEntity.currency.label"),
    })
    await currency.click()
    await page
      .getByRole("option", { name: translate("en", "settings.fiat.eur.title") })
      .click()
    await expect(
      page.getByText(translate("en", "settings.documents.switchOffToChange"))
    ).toBeVisible()
    await expect(currency).toContainText(
      translate("en", "settings.fiat.czk.title")
    )
  })

  await test.step("the identity and the switch persist after a reload", async () => {
    await reloadPage(page, "en", "settings.legalEntity.title")
    await expect(field(page, "settings.documents.legalName")).toHaveValue(
      "Lípa Gastro s.r.o."
    )
    await expect(documentsSwitch(page)).toBeChecked()
  })
})
