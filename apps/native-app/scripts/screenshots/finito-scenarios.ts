import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { testProductLibrary } from "@payky/core/testing/product-library"
import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import {
  billCartByLanguage,
  billCatalogByLanguage,
  businessActivitiesByLanguage,
  type DocumentationLanguage,
  paymentAmountByLanguage,
  splitCartByLanguage,
  statsHistoryDays,
  tableNamesByLanguage,
  tablesCartItemByLanguage,
  weighedItemByLanguage,
} from "@payky/doc-mockups/screenshot-content"
import { expect, type Page } from "@playwright/test"
import { serveCafeLibrary } from "./cafe-library.ts"
import {
  addCart,
  addCatalogItem,
  addTable,
  allowServiceProxy,
  assignTable,
  chooseRefund,
  completeOnboarding,
  createPayment,
  enterAmount,
  escapeRegExp,
  generateDemoData,
  goBack,
  hamburger,
  leaveBill,
  markCashPaid,
  openHome,
  openPaymentMethods,
  openSettings,
  pointCameraAtQrCode,
  refundConfirmButton,
  scrollTo,
  setBankAccount,
  startNewBill,
  startTableBill,
  translate,
  turnOnCardPayments,
  waitForToastGone,
} from "./finito-steps.ts"

/**
 * Takes the shot `name` of the screen as it is. `prepare` brings the screen
 * into place first; a script that shoots one screen at several viewports
 * runs it again after each resize.
 */
export type Shoot = (
  name: ShotName,
  prepare?: (page: Page) => Promise<void>
) => Promise<void>

/**
 * One fresh app driven to a screen, in a phone-sized viewport, then shot.
 * The documentation screenshots and the Google Play listing shoot the same
 * scenarios, each at its own viewports.
 */
export interface ScreenshotScenario {
  readonly name: ShotName
  /**
   * Runs on the e2e export with the fake SwitchioPay on at every load
   * (`switchioOnEveryLoad`), where the card payment method can be turned on;
   * the plain export has no SwitchioPay to offer it.
   */
  readonly switchio?: boolean
  /** Every shot `capture` takes, when it is more than the one named after it. */
  readonly shots?: ReadonlyArray<ShotName>
  /** The shots the documentation also takes in a desktop window. */
  readonly desktopShots?: ReadonlyArray<ShotName>
  readonly capture: (
    page: Page,
    language: DocumentationLanguage,
    shoot: Shoot
  ) => Promise<void>
}

export function scenarioShots(
  scenario: ScreenshotScenario
): ReadonlyArray<ShotName> {
  return scenario.shots ?? [scenario.name]
}

/**
 * React Native Web scrolls inside each screen's ScrollView; focusing a
 * control near the bottom can still scroll the document itself, which lifts
 * the screen and shows the menu bar laid out below it. Run before each shot.
 */
export async function resetDocumentScroll(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.scrollingElement !== null) {
      document.scrollingElement.scrollTop = 0
    }
  })
}

export const scenarios: ReadonlyArray<ScreenshotScenario> = [
  {
    name: "home",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await enterAmount(page, language)
      await shoot("home")
    },
  },
  {
    name: "payment",
    // The card among the methods on offer, the transfer's QR still showing.
    switchio: true,
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await openSettings(page, language)
      await openPaymentMethods(page, language)
      await turnOnCardPayments(page, language)
      await goBack(page, language)
      await openHome(page, language)
      await createPayment(page, language, paymentAmountByLanguage[language])
      await expect(
        page.getByRole("button", {
          name: translate(language, "paymentWait.copyQr"),
        })
      ).toBeEnabled()
      // The tip's click leaves the pointer over the confirm button, pressed.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("payment")
    },
  },
  {
    name: "paid",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      // The payment shot's, confirmed: the landing's demo leads from it here.
      await createPayment(page, language, paymentAmountByLanguage[language])
      await page
        .getByRole("button", {
          name: translate(language, "paymentWait.ibanPaid.action"),
        })
        .click()
      await page
        .getByRole("heading", { name: translate(language, "paymentWait.paid") })
        .waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(1000)
      await shoot("paid")
    },
  },
  {
    name: "settings",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await openSettings(page, language)
      await shoot("settings")
    },
  },
  {
    name: "bill",
    async capture(page, language, shoot) {
      await serveCafeLibrary(page)
      await completeOnboarding(page, language, "pos")
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item, { fromLibrary: true })
      }
      await page.goto("/")
      await startNewBill(page, language)
      await addCart(page, language, billCartByLanguage[language])
      // The summary stays closed: open, it dims the items' pictures.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("bill")
    },
  },
  {
    name: "tables",
    async capture(page, language, shoot) {
      await serveCafeLibrary(page)
      await completeOnboarding(page, language, "pos")
      const tableNames = tableNamesByLanguage[language]
      for (const name of tableNames) {
        await addTable(page, language, name)
      }
      const cartItem = tablesCartItemByLanguage[language]
      await addCatalogItem(page, language, cartItem, { fromLibrary: true })
      await page.goto("/")

      const parkCartOnTable = async (tableName: string) => {
        await startNewBill(page, language)
        await assignTable(page, language, tableName)
        await addCart(page, language, [{ ...cartItem, quantity: 1 }])
        await leaveBill(page, language)
      }
      const [firstTable, secondTable] = tableNames
      await parkCartOnTable(firstTable)
      await parkCartOnTable(secondTable)
      await parkCartOnTable(secondTable)

      // The second table's tile counts its two bills on a badge.
      await expect(
        page
          .getByTestId("table-tile")
          .filter({ hasText: secondTable })
          .getByRole("button", {
            name: translate(language, "home.sales.tile.bills", { count: 2 }),
          })
      ).toBeVisible()
      await shoot("tables")
    },
  },
  {
    name: "table-bill",
    async capture(page, language, shoot) {
      await serveCafeLibrary(page)
      await completeOnboarding(page, language, "pos")
      const tableName = tableNamesByLanguage[language][3]
      await addTable(page, language, tableName)
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item, { fromLibrary: true })
      }
      await page.goto("/")
      await startTableBill(page, language, tableName)
      await addCart(page, language, splitCartByLanguage[language])
      // The summary stays closed: open, it dims the items' pictures.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("table-bill")
    },
  },
  {
    name: "items",
    async capture(page, language, shoot) {
      await serveCafeLibrary(page)
      await completeOnboarding(page, language)
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item, { fromLibrary: true })
      }
      await shoot("items")
    },
  },
  {
    name: "split",
    async capture(page, language, shoot) {
      await serveCafeLibrary(page)
      await completeOnboarding(page, language, "pos")
      const cart = splitCartByLanguage[language]
      for (const item of cart) {
        await addCatalogItem(page, language, item, { fromLibrary: true })
      }
      await page.goto("/")
      await startNewBill(page, language)
      await addCart(page, language, cart)

      await page
        .getByRole("button", {
          name: translate(language, "bill.split.button.aria"),
        })
        .click()
      const dialog = page.getByRole("dialog")
      for (const item of cart.slice(1)) {
        await dialog
          .getByRole("button", {
            name: translate(language, "bill.split.increase.aria", {
              name: item.name,
            }),
          })
          .click()
      }
      // The dialog slides in; let it settle before the shot.
      await page.waitForTimeout(400)
      await shoot("split")
    },
  },
  {
    name: "stats",
    shots: ["stats", "stats-charts"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await generateDemoData(page, language, statsHistoryDays)

      await page.goto("/activity/stats?period=last7Days")
      await page
        .getByText(translate(language, "stats.kpi.netRevenue"))
        .first()
        .waitFor()
      // The revenue chart draws in after the figures.
      await page.waitForTimeout(1000)
      await shoot("stats")

      // Lower down, the charts, scrolled to the top of the screen.
      await shoot("stats-charts", async () => {
        await page
          .getByText(translate(language, "stats.chart.title"))
          .first()
          .evaluate((element) => {
            element.scrollIntoView({ block: "start", behavior: "instant" })
          })
        await page.waitForTimeout(500)
      })
    },
  },
  {
    // Onboarding's screens for the help center's first-run guide.
    name: "welcome",
    shots: ["welcome", "business-setup", "selling", "starter-pack"],
    async capture(page, language, shoot) {
      // The export's library host answers 404; the starter packs need one.
      await page.route("**/product-library/v1/library.json", (route) =>
        route.fulfill({ json: testProductLibrary })
      )
      await page.goto("/")
      const start = page.getByRole("button", {
        name: translate(language, "onboarding.welcome.new"),
      })
      await start.waitFor()
      await shoot("welcome")

      await start.click()
      await page
        .getByRole("textbox", {
          name: translate(language, "onboarding.setup.name.label"),
        })
        .fill(translate(language, "onboarding.businessName.placeholder"))
      await page
        .getByRole("textbox", {
          name: translate(language, "onboarding.setup.account.label"),
        })
        .fill("2000145399/0800")
      await page.locator(":focus").blur()
      await shoot("business-setup")

      await page
        .getByRole("button", {
          name: translate(language, "onboarding.continue"),
        })
        .click()
      await page
        .getByRole("radio", {
          name: translate(language, "onboarding.selling.pos.title"),
        })
        .click()
      await page.waitForTimeout(300)
      await shoot("selling")

      await page
        .getByRole("radio", {
          name: testProductLibrary.packs[0]?.names[language] ?? "",
        })
        .click()
      const fields = page.getByRole("textbox", {
        name: translate(language, "catalog.starterPack.priceLabel", {
          name: "",
        }),
      })
      await fields.first().waitFor()
      for (const [index, field] of (await fields.all()).entries()) {
        await field.fill(["59", "75", "65"][index] ?? "89")
      }
      await page.locator(":focus").blur()
      await shoot("starter-pack", async () => {
        await scrollTo(
          page,
          page.getByRole("heading", {
            name: translate(language, "onboarding.starterPack.title"),
          }),
          "start"
        )
      })
    },
  },
  {
    name: "open-account",
    async capture(page, language, shoot) {
      await page.goto("/")
      await page
        .getByRole("button", {
          name: translate(language, "onboarding.welcome.restore"),
        })
        .click()
      await page.getByTestId("open-account-choice").waitFor()
      await shoot("open-account")
    },
  },
  {
    name: "backup",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto("/settings/security")
      await page
        .getByText(translate(language, "settings.security.mnemonic.title"))
        .first()
        .waitFor()
      await shoot("backup")
    },
  },
  {
    name: "fio",
    // The Fio Plugin with a token and its check on, behind the proxy a
    // browser needs (service-proxy/0001); the check's calls fail unseen.
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await allowServiceProxy(page, language)
      await setBankAccount(page, language, "2000145399/2010")
      await page.goto("/settings/payment-accounts/iban/fio-plugin")
      await page
        .getByRole("textbox", {
          name: translate(language, "settings.fioPlugin.token.label"),
        })
        .fill("documentation-fio-token")
      await page
        .getByRole("button", {
          name: translate(language, "settings.fioPlugin.tokens.add.submit"),
        })
        .click()
      await waitForToastGone(
        page,
        translate(language, "settings.fioPlugin.tokens.add.saved")
      )
      const active = page.getByRole("switch", {
        name: translate(language, "settings.fioPlugin.active.label"),
      })
      await active.click()
      await expect(active).toBeChecked()
      await shoot("fio")
    },
  },
  {
    name: "moneta",
    // A connected MONETA token, the bank answered in the proxy's place.
    async capture(page, language, shoot) {
      await page.route("**/api/proxy/moneta", async (route) => {
        const path = route.request().headers()["x-proxy-path"] ?? ""
        await route.fulfill({
          headers: { "x-service-proxy": "upstream" },
          json: path.includes("/transactions")
            ? { pageCount: 1, transactions: [] }
            : {
                pageCount: 1,
                accounts: [
                  {
                    id: "main",
                    identification: { iban: "CZ3506000000002000145399" },
                  },
                ],
              },
        })
      })
      await completeOnboarding(page, language)
      await allowServiceProxy(page, language)
      await setBankAccount(page, language, "2000145399/0600")
      await page.goto("/settings/payment-accounts/iban/moneta-plugin")
      await page
        .getByLabel(translate(language, "settings.monetaPlugin.token.label"))
        .fill("documentation-moneta-token")
      await page
        .getByRole("button", {
          name: translate(language, "settings.monetaPlugin.connect.submit"),
          exact: true,
        })
        .click()
      await waitForToastGone(
        page,
        translate(language, "settings.monetaPlugin.connect.saved")
      )
      await shoot("moneta")
    },
  },
  {
    name: "eet-intro",
    shots: ["eet-intro", "eet-certificate", "eet-transfer", "eet-enable"],
    // The e2e export: its certificate picker hands over the mock server's
    // generated certificate, which a document chooser cannot be driven to.
    switchio: true,
    async capture(page, language, shoot) {
      const button = (key: TranslationKey) =>
        page.getByRole("button", { name: translate(language, key) })
      const label = (key: TranslationKey) =>
        page.getByLabel(translate(language, key), { exact: true })
      const reporting = page.getByRole("switch", {
        name: translate(language, "settings.eet.enabled.label"),
      })
      await pointCameraAtQrCode(page)
      await completeOnboarding(page, language)
      // EET reports only what gets a document (eet/0019): documents are on.
      await page.goto("/e2e/setUpDocuments?switchOn=true&documentPolicy=always")
      await page.getByText(/^E2E OK setUpDocuments/u).waitFor()
      await page.goto("/settings/eet")
      await reporting.waitFor()
      await shoot("eet-intro")

      await label("settings.eet.establishment.label").fill("24")
      await button("inlineEdit.save").click()
      await waitForToastGone(page, translate(language, "inlineEdit.saved"))
      await page
        .getByText(
          translate(language, "settings.eet.certificateScreen.title"),
          {
            exact: true,
          }
        )
        .click()
      await button("settings.eet.certificateScreen.thisDevice").waitFor()
      await shoot("eet-certificate")

      // How a payment terminal, which has no file to pick, gets it (eet/0016).
      await button("settings.eet.certificateScreen.otherDevice").click()
      await button("scanner.torch.on").waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("eet-transfer")
      await page.goBack()

      await button("settings.eet.certificateScreen.thisDevice").click()
      await page.getByText("CZ1234567890.p12").waitFor()
      await page
        .getByLabel(
          translate(language, "settings.eet.certificate.password.label")
        )
        .fill("generated-e2e-password")
      await button("settings.eet.certificateScreen.load").click()
      await button("settings.eet.certificateScreen.save").click()
      await reporting.click()
      await expect(reporting).toBeChecked()
      // The switch's row lit under the pointer: move off its hover fill.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("eet-enable")
    },
  },
  {
    // Receipts with documents on and their policy, then a transfer the
    // policy asks about, the identity seeded through the e2e bridge.
    name: "receipts-settings",
    shots: ["receipts-settings", "document-question"],
    switchio: true,
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto("/e2e/setUpDocuments?switchOn=true&documentPolicy=always")
      await page.getByText(/^E2E OK setUpDocuments/u).waitFor()
      await page.goto("/settings/receipts")
      const ask = page.getByRole("radio", {
        name: new RegExp(
          `^${escapeRegExp(translate(language, "settings.methodPolicy.ask"))}`,
          "u"
        ),
      })
      await ask.waitFor()
      await page.waitForTimeout(500)
      await shoot("receipts-settings")

      await ask.click()
      await expect(ask).toBeChecked()
      await page.goto("/")
      await createPayment(page, language, paymentAmountByLanguage[language])
      await page
        .getByRole("button", {
          name: translate(language, "paymentWait.ibanPaid.action"),
        })
        .click()
      await page.getByTestId("paid-document-question").waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("document-question")
    },
  },
  {
    // The receipt's footer, written with the screen's own suggestions.
    name: "receipt-footer",
    switchio: true,
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto("/e2e/setUpDocuments?switchOn=true&documentPolicy=always")
      await page.getByText(/^E2E OK setUpDocuments/u).waitFor()
      await page.goto("/settings/receipts/footer")
      await page
        .getByRole("textbox", {
          name: translate(language, "settings.receipts.footer.label"),
        })
        .fill("Děkujeme za návštěvu!\nWi-Fi: lipa-host\nwww.kavarnaulipy.cz")
      await page.locator(":focus").blur()
      await page.waitForTimeout(500)
      await shoot("receipt-footer")
    },
  },
  {
    // A VAT payer's keypad with a line of each of two kinds of goods, then
    // the documents a few such sales leave in Accounting and their export.
    name: "accounting-documents",
    shots: [
      "keypad-lines",
      "accounting-documents",
      "accounting-summary",
      "accounting-export",
    ],
    desktopShots: ["accounting-documents"],
    switchio: true,
    async capture(page, language, shoot) {
      const typeLine = async (amount: string, item: TranslationKey) => {
        await enterAmount(page, language, amount)
        await page
          .getByRole("button", {
            name: new RegExp(
              `^${escapeRegExp(translate(language, item))}`,
              "u"
            ),
          })
          .click()
      }
      const pay = async (method: "cash" | "iban") => {
        await page
          .getByRole("button", {
            name: new RegExp(
              `^${escapeRegExp(translate(language, "home.saleLines.pay", { amount: "" }).trim())}`,
              "u"
            ),
          })
          .click()
        await page
          .getByRole("radio", {
            name: new RegExp(
              `^${escapeRegExp(translate(language, "paymentTip.none"))}`,
              "u"
            ),
          })
          .click()
        if (method === "cash") {
          await markCashPaid(page, language)
        } else {
          await page
            .getByRole("button", {
              name: translate(language, "paymentWait.ibanPaid.action"),
            })
            .click()
        }
        await page
          .getByRole("button", {
            name: translate(language, "paymentWait.back"),
          })
          .click()
        // Else the way home overtakes the goto after the last sale.
        await hamburger(page, language).waitFor()
      }

      await completeOnboarding(page, language)
      await page.goto(
        "/e2e/setUpDocuments?vatPayer=true&switchOn=true&documentPolicy=always"
      )
      await page.getByText(/^E2E OK setUpDocuments/u).waitFor()
      await page.goto("/")
      await typeLine("450", "taxRatePrompt.generalItem.food")
      await typeLine("120", "taxRatePrompt.generalItem.alcoholicDrinks")
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("keypad-lines")
      await pay("cash")
      // The rest of the month. The landing's spreadsheet beside the documents
      // (landing/0025, `landing-accountant.tsx`) sums the same sales.
      await typeLine("2350", "taxRatePrompt.generalItem.food")
      await pay("iban")
      await typeLine("890", "taxRatePrompt.generalItem.nonAlcoholicDrinks")
      await typeLine("4165", "taxRatePrompt.generalItem.food")
      await pay("iban")
      await typeLine("3480", "taxRatePrompt.generalItem.food")
      await typeLine("1260", "taxRatePrompt.generalItem.alcoholicDrinks")
      await pay("cash")
      await typeLine("5200", "taxRatePrompt.generalItem.food")
      await typeLine("1840", "taxRatePrompt.generalItem.alcoholicDrinks")
      await pay("iban")
      await typeLine("2890", "taxRatePrompt.generalItem.food")
      await pay("cash")
      await typeLine("6450", "taxRatePrompt.generalItem.food")
      await pay("iban")
      await typeLine("1975", "taxRatePrompt.generalItem.food")
      await typeLine("640", "taxRatePrompt.generalItem.nonAlcoholicDrinks")
      await pay("cash")

      await page.goto("/accounting")
      const openExport = page.getByRole("button", {
        name: translate(language, "accountingExport.title"),
      })
      await openExport.waitFor()
      await page.waitForTimeout(1000)
      await shoot("accounting-documents")

      await page.goto("/accounting?kind=summary")
      await openExport.waitFor()
      await page.waitForTimeout(1000)
      await shoot("accounting-summary")

      await openExport.click()
      await expect(
        page.getByRole("button", {
          name: translate(language, "accountingExport.submit"),
          exact: true,
        })
      ).toBeEnabled()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("accounting-export")
    },
  },
  {
    // A café and a shop under one business: the switch, the item's business
    // activity, then the day's takings split by it.
    name: "accounting-activities",
    shots: [
      "experimental-features",
      "item-activity",
      "accounting-activities",
      "tile-activity",
      "keypad-activities",
    ],
    // The e2e export has the documents' setup, not only the SwitchioPay.
    switchio: true,
    async capture(page, language, shoot) {
      const { cafe, shop, cafeItem, shopItem, cafeTile, shopTile } =
        businessActivitiesByLanguage[language]
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true })
      const field = page.getByRole("combobox", {
        name: translate(language, "catalog.items.form.businessActivity.label"),
      })
      const defaultName = translate(
        language,
        "catalog.items.form.businessActivity.defaultName"
      )
      const sell = async (items: ReadonlyArray<typeof cafeItem>) => {
        await startNewBill(page, language)
        await addCart(
          page,
          language,
          items.map((item) => ({ ...item, quantity: 1 }))
        )
        // Pay pressed before the last item is on the bill charges without it.
        await expect(page.getByTestId("bill-summary-trigger")).toContainText(
          String(items.reduce((total, { price }) => total + Number(price), 0))
        )
        await button(translate(language, "home.pay")).click()
        await page
          .getByRole("radio", {
            name: new RegExp(
              `^${escapeRegExp(translate(language, "paymentTip.none"))}`,
              "u"
            ),
          })
          .click()
        await markCashPaid(page, language)
        await button(translate(language, "paymentWait.back")).click()
        // Else the way home overtakes the goto after the last sale.
        await hamburger(page, language).waitFor()
      }

      await completeOnboarding(page, language, "pos")
      await page.goto("/e2e/setUpDocuments?switchOn=true&documentPolicy=always")
      await page.getByText(/^E2E OK setUpDocuments/u).waitFor()

      await page.goto("/settings/features")
      const toggle = page.getByRole("switch", {
        name: translate(language, "settings.features.businessActivities"),
      })
      await toggle.click()
      await expect(toggle).toBeChecked()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("experimental-features")

      await addCatalogItem(page, language, cafeItem)
      await addCatalogItem(page, language, shopItem)
      await page.getByText(shopItem.name, { exact: true }).first().click()

      await field.click()
      await button(
        translate(language, "catalog.items.form.businessActivity.edit.aria", {
          name: defaultName,
        })
      ).click()
      await page
        .getByRole("textbox", {
          name: translate(language, "catalog.businessActivity.form.name.label"),
        })
        .fill(cafe)
      await button(
        translate(language, "catalog.businessActivity.form.save")
      ).click()
      await expect(field).toHaveText(cafe)
      // Closing, it still takes the press meant for the field under it.
      await expect(page.getByRole("dialog")).toBeHidden()

      await field.click()
      await page
        .getByPlaceholder(
          translate(language, "catalog.items.form.businessActivity.search")
        )
        .fill(shop)
      await page
        .getByRole("option", {
          name: translate(language, "catalog.items.form.businessActivity.add", {
            name: shop,
          }),
        })
        .click()
      await expect(field).toHaveText(shop)
      await expect(page.getByRole("dialog")).toBeHidden()
      await field.click()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("item-activity")

      await page.goto("/")
      await sell([cafeItem, shopItem])
      await sell([cafeItem])

      await page.goto("/accounting?kind=summary")
      // Closed, only the first row has an amount, both activities' together.
      for (const activity of [cafe, shop]) {
        await page.getByRole("button", { name: `· ${activity}` }).click()
      }
      await page.mouse.move(0, 0)
      await page.waitForTimeout(1000)
      await shoot("accounting-activities", async () => {
        await scrollTo(
          page,
          page.getByRole("button", { name: `· ${cafe}` }),
          "center"
        )
      })

      await page.goto("/settings/home-screen")
      const numpad = page.getByRole("checkbox", {
        name: translate(language, "nav.numpad"),
      })
      await numpad.click()
      await expect(numpad).toBeChecked()
      const tileName = page.getByRole("textbox", {
        name: translate(language, "settings.keypadTiles.name.label"),
        exact: true,
      })
      const saveTile = async (name: string) => {
        await button(translate(language, "settings.keypadTiles.save")).click()
        await expect(page.getByRole("dialog")).toBeHidden()
        await button(name).waitFor()
      }
      await page.goto("/settings/general-items")
      // A non-payer's one built-in tile, Czech in every language.
      await button("Zboží a služby").click()
      await tileName.fill(cafeTile)
      await saveTile(cafeTile)
      await button(translate(language, "settings.keypadTiles.add")).click()
      await tileName.fill(shopTile)
      await field.click()
      await page
        .getByRole("option", { name: new RegExp(`^${shop}`, "u") })
        .click()
      await expect(field).toHaveText(shop)
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("tile-activity")
      await saveTile(shopTile)

      await page.goto("/")
      for (const [amount, tile] of [
        ["130", cafeTile],
        ["290", shopTile],
      ] as const) {
        await enterAmount(page, language, amount)
        await page
          .getByRole("button", { name: new RegExp(`^${tile}`, "u") })
          .click()
      }
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("keypad-activities")
    },
  },
  {
    // An item sold by weight: its form, then the till asking for how much.
    name: "item-unit",
    shots: ["item-unit", "bill-quantity"],
    async capture(page, language, shoot) {
      const item = weighedItemByLanguage[language]
      const textbox = (label: TranslationKey) =>
        page.getByRole("textbox", {
          name: translate(language, label),
          exact: true,
        })
      await completeOnboarding(page, language, "pos")
      await page.goto("/settings/items")
      await page
        .getByRole("button", {
          name: translate(language, "catalog.editor.more"),
        })
        .first()
        .click()
      await page
        .getByText(translate(language, "catalog.editor.addFull"))
        .click()
      await textbox("catalog.items.form.name.label").fill(item.name)
      await textbox("catalog.items.form.price.label").fill(item.price)
      await page
        .getByRole("combobox", {
          name: translate(language, "catalog.items.form.unit.label"),
        })
        .click()
      await page
        .getByRole("radio", {
          name: translate(language, "unit.KGM"),
          exact: true,
        })
        .click()
      await page
        .getByRole("switch", {
          name: translate(
            language,
            "catalog.items.form.customUnitQuantity.label"
          ),
        })
        .click()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("item-unit", async () => {
        await scrollTo(page, textbox("catalog.items.form.price.label"), "start")
      })
      await page
        .getByRole("button", {
          name: translate(language, "catalog.items.form.save.create"),
        })
        .click()
      await page.getByText(item.name, { exact: true }).first().waitFor()

      await page.goto("/")
      await startNewBill(page, language)
      await page
        .getByRole("button", {
          name: translate(language, "bill.brick.add.aria", { name: item.name }),
        })
        .click()
      await textbox("bill.brick.quantity.input.aria").fill(
        language === "en" ? "0.35" : "0,35"
      )
      await page.waitForTimeout(500)
      await shoot("bill-quantity")
    },
  },
  {
    // A demo café's day of sales and the money behind them.
    name: "sales",
    shots: ["sales", "transactions"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await generateDemoData(page, language, 2)
      await page.goto("/activity")
      await page
        .getByText(translate(language, "activity.filter.missingDocument"))
        .first()
        .waitFor()
      await page.waitForTimeout(1500)
      await shoot("sales")
      await page.goto("/accounting/transactions")
      await page
        .getByText(
          translate(language, "activity.transactions.filter.unclaimed")
        )
        .first()
        .waitFor()
      await page.waitForTimeout(1500)
      await shoot("transactions")
    },
  },
  {
    // A cash payment, part of it refunded: the refund screen, then the
    // payment's detail with the refund listed.
    name: "refund",
    shots: ["refund", "refunds"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await createPayment(page, language, paymentAmountByLanguage[language])
      await markCashPaid(page, language)
      await page
        .getByRole("button", {
          name: translate(language, "paymentWait.detail"),
        })
        .click()
      await page
        .getByRole("button", {
          name: translate(language, "paymentDetail.refunds.action"),
        })
        .click()
      await chooseRefund(page, language, "part")
      await page
        .getByRole("textbox", {
          name: translate(language, "refund.dialog.amount.label"),
        })
        .fill(language === "cs" ? "100" : "2")
      await page.locator(":focus").blur()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("refund")

      await refundConfirmButton(page, language).click()
      const refunds = page.getByText(
        translate(language, "paymentDetail.refunds.title"),
        { exact: true }
      )
      await refunds.waitFor()
      await waitForToastGone(page, translate(language, "refund.created"))
      await shoot("refunds", async () => {
        await scrollTo(page, refunds, "start")
      })
    },
  },
  {
    name: "tax-rates",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto("/settings/tax-rates")
      await page
        .getByText(translate(language, "settings.taxRates.active.title"), {
          exact: true,
        })
        .waitFor()
      await shoot("tax-rates")
    },
  },
  {
    // The PIN lock on over three devices: this one the owner's, a till
    // tablet and a waiter's phone, the two seeded through the e2e bridge.
    name: "devices",
    shots: ["devices", "add-device"],
    switchio: true,
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      const [own, tablet, phone] = deviceNamesByLanguage[language]
      // This device is named after the headless browser ("… · Linux").
      await page.goto("/settings/access")
      await page.getByText(/ · /u).first().click()
      await page
        .getByRole("button", {
          name: translate(language, "access.device.rename"),
        })
        .click()
      await page
        .getByRole("textbox", {
          name: translate(language, "access.device.name"),
        })
        .fill(own)
      await page
        .getByRole("button", { name: translate(language, "access.save") })
        .click()
      await page
        .getByRole("textbox", {
          name: translate(language, "access.device.name"),
        })
        .waitFor({ state: "hidden" })
      for (const name of [tablet, phone]) {
        await page.goto(`/e2e/seedDevice?name=${encodeURIComponent(name)}`)
        await page.getByText(/^E2E OK seedDevice/u).waitFor()
      }

      await page.goto("/settings/access")
      await page
        .getByRole("switch", {
          name: translate(language, "access.list.lock.switch"),
        })
        .click()
      for (const label of ["access.newPin.label", "access.newPin.repeat"]) {
        await page
          .getByRole("textbox", {
            name: translate(language, label as TranslationKey),
          })
          .fill("4821")
      }
      await page
        .getByRole("button", {
          name: translate(language, "access.wizard.next"),
        })
        .click()
      // This device is listed first; every device starts as a waiter's phone.
      await page.getByRole("combobox").first().click()
      await chooseRole(page, language, "access.role.owner")
      await page
        .getByRole("combobox", {
          name: translate(language, "access.wizard.role.label", {
            name: tablet,
          }),
        })
        .click()
      await chooseRole(page, language, "access.role.counter")
      await page
        .getByRole("button", {
          name: translate(language, "access.wizard.turnOn"),
        })
        .click()
      await page
        .getByText(translate(language, "access.list.lock.changePin"))
        .waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("devices")

      await page
        .getByText(translate(language, "access.devices.add"), { exact: true })
        .click()
      await page
        .getByText(translate(language, "access.addDevice.role.title"))
        .waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("add-device")
    },
  },
  {
    name: "table-areas",
    shots: ["table-areas", "table-plan", "home-plan"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language, "pos")
      const [hall, terrace] = areaNamesByLanguage[language]
      for (const area of [hall, terrace]) {
        await page.goto("/settings/tables")
        await page
          .getByRole("button", {
            name: translate(language, "catalog.areas.add"),
          })
          .click()
        await page
          .getByRole("textbox", {
            name: translate(language, "catalog.areas.form.name.label"),
            exact: true,
          })
          .fill(area)
        // A room of 7 × 5 m, so the plan fills the phone's screen.
        for (const [key, steps] of [
          ["catalog.areas.form.width.decrease", 6],
          ["catalog.areas.form.depth.decrease", 4],
        ] as const) {
          for (let step = 0; step < steps; step++) {
            await page
              .getByRole("button", { name: translate(language, key) })
              .click()
          }
        }
        await page
          .getByRole("button", {
            name: translate(language, "catalog.areas.form.save.create"),
          })
          .last()
          .click()
        await page
          .getByText(
            translate(language, "catalog.tables.addToArea", { area }),
            { exact: true }
          )
          .waitFor()
      }
      const tables = tableNamesByLanguage[language]
      const seats = ["2", "4", "4", "6", "4", "2"] as const
      for (const [index, name] of tables.entries()) {
        await page
          .getByText(
            translate(language, "catalog.tables.addToArea", {
              area: index < 4 ? hall : terrace,
            }),
            { exact: true }
          )
          .click()
        await page
          .getByRole("textbox", {
            name: translate(language, "catalog.tables.form.name.label"),
            exact: true,
          })
          .fill(name)
        await page
          .getByRole("textbox", {
            name: translate(language, "catalog.tables.form.seatCount.label"),
            exact: true,
          })
          .fill(seats[index] ?? "4")
        await page
          .getByRole("button", {
            name: translate(language, "catalog.tables.form.save.create"),
          })
          .last()
          .click()
        await page
          .getByRole("link", { name: new RegExp(`^${escapeRegExp(name)} `) })
          .waitFor()
      }
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("table-areas")

      // The hall's plan, arranged by its empty state's own button.
      await page
        .getByRole("button", {
          name: translate(language, "catalog.areas.plan"),
        })
        .first()
        .click()
      await page
        .getByRole("button", {
          name: translate(language, "catalog.tablePlan.arrange"),
        })
        .first()
        .click()
      await page
        .getByLabel(new RegExp(`^${escapeRegExp(tables[0])}, `, "u"))
        .first()
        .waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("table-plan")

      // Home's Bills mode on the hall's plan, two of its tables taken.
      const cartItem = tablesCartItemByLanguage[language]
      await addCatalogItem(page, language, cartItem)
      await page.goto("/")
      for (const table of [tables[1], tables[3]]) {
        await startTableBill(page, language, table)
        await addCart(page, language, [{ ...cartItem, quantity: 2 }])
        await leaveBill(page, language)
      }
      await page
        .getByRole("radio", {
          name: new RegExp(`^${escapeRegExp(hall)} `, "u"),
        })
        .click()
      await page
        .getByLabel(translate(language, "home.sales.view.plan"), {
          exact: true,
        })
        .click()
      await page.getByTestId("plan-table").first().waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("home-plan")
    },
  },
  {
    name: "tips",
    shots: ["tip-settings", "tip-step"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto("/settings/tips")
      await page
        .getByRole("heading", {
          name: translate(language, "settings.tips.title"),
        })
        .first()
        .waitFor()
      await page.waitForTimeout(500)
      await shoot("tip-settings")

      await page.goto("/")
      await enterAmount(page, language, "180")
      await page
        .getByRole("button", {
          name: translate(language, "home.pay"),
          exact: true,
        })
        .click()
      await page
        .getByRole("radio", {
          name: new RegExp(
            `^${escapeRegExp(translate(language, "paymentTip.none"))}`
          ),
        })
        .waitFor()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("tip-step")
    },
  },
  {
    name: "accounts",
    shots: ["accounts"],
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await generateDemoData(page, language, 1)
      await page.goto("/settings/accounts")
      await page
        .getByRole("button", {
          name: translate(language, "settings.accounts.list.switch"),
        })
        .first()
        .waitFor()
      await page.waitForTimeout(500)
      await shoot("accounts")
    },
  },
  {
    name: "bitcoin",
    shots: ["bitcoin-settings", "bitcoin-payment"],
    // The e2e export: its fake Spark wallet holds a balance and issues
    // invoices without Spark's operators.
    switchio: true,
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      await page.goto(
        "/e2e/fake?spark=funded&next=/settings/payment-accounts/bitcoin"
      )
      await page
        .getByRole("button", {
          name: translate(language, "settings.cashuAccount.withdraw"),
        })
        .first()
        .waitFor()
      await page.waitForTimeout(500)
      // The field masks the wallet's words in the APK but not on the web:
      // the documentation masks them the way the APK does.
      await page.locator("textarea, input").evaluateAll((elements) => {
        for (const element of elements) {
          element.style.setProperty("-webkit-text-security", "disc")
        }
      })
      await shoot("bitcoin-settings")

      await page.goto("/e2e/fake?spark=funded&next=/")
      await page
        .getByRole("button", {
          name: translate(language, "home.pay"),
          exact: true,
        })
        .waitFor()
      await createPayment(page, language, paymentAmountByLanguage[language])
      await page
        .getByRole("tab", {
          name: translate(language, "paymentWait.method.bitcoin"),
        })
        .click()
      await expect(
        page.getByRole("button", {
          name: translate(language, "paymentWait.copyQr"),
        })
      ).toBeEnabled()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      await shoot("bitcoin-payment")
    },
  },
]

const areaNamesByLanguage: Record<
  DocumentationLanguage,
  readonly [hall: string, terrace: string]
> = {
  cs: ["Sál", "Terasa"],
  sk: ["Sála", "Terasa"],
  en: ["Hall", "Terrace"],
}

const deviceNamesByLanguage: Record<
  DocumentationLanguage,
  readonly [own: string, tablet: string, phone: string]
> = {
  cs: ["Můj telefon", "Tablet u pultu", "Mobil – Jana"],
  sk: ["Môj telefón", "Tablet pri pulte", "Mobil – Jana"],
  en: ["My phone", "Counter tablet", "Jana's phone"],
}

/** Picks `role` in the open role select, whose options are radios. */
async function chooseRole(
  page: Page,
  language: DocumentationLanguage,
  role: TranslationKey
): Promise<void> {
  await page
    .getByRole("radio", {
      name: new RegExp(`^${escapeRegExp(translate(language, role))}`, "u"),
    })
    .click()
}
