import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { soleTraderRegisterEntry } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { Page } from "@playwright/test"
import { cutOffAres, routeFakeAres } from "./support/ares-mocks.ts"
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

// The establishment card below the documents card repeats the address
// labels; the documents card's field comes first.
const field = (page: Page, labelKey: TranslationKey) =>
  page
    .getByRole("textbox", { name: translate("en", labelKey), exact: true })
    .first()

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

test("a Czech account in CZK is offered the documents section with its switch off, and a Slovak account is not", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await openCzechBusiness(page)

  await expect(documentsSwitch(page)).toBeVisible()
  await expect(documentsSwitch(page)).not.toBeChecked()

  await pickInlineOption(
    page,
    "settings.legalEntity.country.label",
    translate("en", "country.sk")
  )
  await expect(documentsSwitch(page)).toHaveCount(0)
  await expect(
    page.getByText(translate("en", "settings.documents.title"))
  ).toHaveCount(0)
})

test("the merchant fills the identity, switches documents on and cannot break them while they are on", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await openCzechBusiness(page)

  await test.step("an empty identity lists every required value and keeps the switch off", async () => {
    await expect(missingValues(page)).toContainText(
      [
        "settings.documents.legalName",
        "settings.documents.addressLine",
        "settings.documents.city",
        "settings.documents.postalCode",
        "settings.documents.registrationNumber",
        "settings.documents.registerEntry",
      ]
        .map((key) => translate("en", key as TranslationKey))
        .join(", ")
    )
    await expect(documentsSwitch(page)).toBeDisabled()
  })

  await test.step("an IČO with a wrong check digit is refused where it is typed", async () => {
    const ico = field(page, "settings.documents.registrationNumber")
    await ico.fill("25596642")
    await ico.press("Enter")
    await expect(
      page.getByText(
        translate("en", "settings.documents.registrationNumberInvalid")
      )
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
      field(page, "settings.documents.addressLine"),
      "Lipová 12"
    )
    await fillInlineField(page, field(page, "settings.documents.city"), "Brno")
    await fillInlineField(
      page,
      field(page, "settings.documents.postalCode"),
      "602 00"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.registrationNumber"),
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
      page.getByText(translate("en", "settings.documents.vatNumberMissing"))
    ).toBeVisible()
    await expect(vatPayer).not.toBeChecked()
  })

  await test.step("a DIČ is checked by its form, and with it the account becomes a VAT payer", async () => {
    const dic = field(page, "settings.documents.vatNumber")
    await dic.fill("25596641")
    await dic.press("Enter")
    await expect(
      page.getByText(translate("en", "settings.documents.vatNumberInvalid"))
    ).toBeVisible()
    await dic.press("Escape")
    await fillInlineField(page, dic, "CZ25596641")
    await toggleInlineCheckbox(page, "settings.legalEntity.vatPayer.label")
    await expect(missingValues(page)).toHaveCount(0)
  })

  await test.step("clearing the DIČ is refused while documents are on", async () => {
    const dic = field(page, "settings.documents.vatNumber")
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

test("the merchant enters only the IČO and types the identity by hand when ARES does not answer for another IČO", async ({
  page,
}) => {
  await seedOnboarding(page, "en", { fiatCurrency: "CZK" })
  await openCzechBusiness(page)
  const ares = await routeFakeAres(page)

  await test.step("the IČO alone fills the name, the sídlo, the DIČ and the register entry", async () => {
    await fillInlineField(
      page,
      field(page, "settings.documents.registrationNumber"),
      "25596641"
    )
    await expect(field(page, "settings.documents.legalName")).toHaveValue(
      "Lípa Gastro s.r.o."
    )
    await expect(field(page, "settings.documents.addressLine")).toHaveValue(
      "Dlouhá 12"
    )
    await expect(field(page, "settings.documents.city")).toHaveValue("Praha 1")
    await expect(field(page, "settings.documents.postalCode")).toHaveValue(
      "110 00"
    )
    await expect(field(page, "settings.documents.vatNumber")).toHaveValue(
      "CZ25596641"
    )
    await expect(field(page, "settings.documents.registerEntry")).toHaveValue(
      "C 123456 vedená u Městského soudu v Praze"
    )
    await expect(
      page.getByText(
        translate("en", "settings.documents.aresFilled").replace(
          "{values}",
          [
            "settings.documents.legalName",
            "settings.documents.addressLine",
            "settings.documents.city",
            "settings.documents.postalCode",
            "settings.documents.vatNumber",
            "settings.profile.vatPayer",
            "settings.documents.registerEntry",
          ]
            .map((key) => translate("en", key as TranslationKey))
            .join(", ")
        )
      )
    ).toBeVisible()
    await expect(missingValues(page)).toHaveCount(0)
    expect(ares.lookups).toEqual(["25596641"])
  })

  await test.step("another IČO asks first, clears the first business and finds ARES unreachable", async () => {
    await cutOffAres(page)
    const ico = field(page, "settings.documents.registrationNumber")
    await ico.fill("73109525")
    await ico.press("Enter")
    const question = page.getByRole("alertdialog")
    await expect(question).toContainText("25596641")
    await question
      .getByRole("button", {
        name: translate(
          "en",
          "settings.documents.replaceRegistrationNumber.confirm"
        ),
      })
      .click()

    await expect(
      page.getByText(translate("en", "settings.documents.aresUnreachable"))
    ).toBeVisible()
    await expect(ico).toHaveValue("73109525")
    await expect(field(page, "settings.documents.legalName")).toHaveValue("")
    await expect(field(page, "settings.documents.vatNumber")).toHaveValue("")
    await expect(missingValues(page)).toContainText(
      translate("en", "settings.documents.registerEntry")
    )
  })

  await test.step("the merchant types the identity by hand", async () => {
    await fillInlineField(
      page,
      field(page, "settings.documents.legalName"),
      "Tomáš Javorek"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.addressLine"),
      "č.p. 10"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.city"),
      "Dubová Lhota"
    )
    await fillInlineField(
      page,
      field(page, "settings.documents.postalCode"),
      "395 01"
    )
    await page.getByRole("button", { name: soleTraderRegisterEntry }).click()

    await expect(missingValues(page)).toHaveCount(0)
    await expect(documentsSwitch(page)).toBeEnabled()
  })
})
