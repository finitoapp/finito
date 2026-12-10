import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { testProductLibrary } from "@payky/core/testing/product-library"
import type { ShotName } from "@payky/doc-mockups/compose-mockup"
import {
  billCartByLanguage,
  billCatalogByLanguage,
  type DocumentationLanguage,
  paymentAmountByLanguage,
  splitCartByLanguage,
  statsHistoryDays,
  tableNamesByLanguage,
  tablesCartItemByLanguage,
} from "@payky/doc-mockups/screenshot-content"
import { expect, type Page } from "@playwright/test"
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
  leaveBill,
  markCashPaid,
  openBillSummary,
  openHome,
  openPaymentMethods,
  openSettings,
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
      await createPayment(page, language)
      await markCashPaid(page, language)
      await page.waitForTimeout(350)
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
      await completeOnboarding(page, language, "pos")
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item)
      }
      await page.goto("/")
      await startNewBill(page, language)
      await addCart(page, language, billCartByLanguage[language])
      await openBillSummary(page)
      await shoot("bill")
    },
  },
  {
    name: "tables",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language, "pos")
      const tableNames = tableNamesByLanguage[language]
      for (const name of tableNames) {
        await addTable(page, language, name)
      }
      const cartItem = tablesCartItemByLanguage[language]
      await addCatalogItem(page, language, cartItem)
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
      await completeOnboarding(page, language, "pos")
      const tableName = tableNamesByLanguage[language][3]
      await addTable(page, language, tableName)
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item)
      }
      await page.goto("/")
      await startTableBill(page, language, tableName)
      await addCart(page, language, splitCartByLanguage[language])
      await openBillSummary(page)
      await shoot("table-bill")
    },
  },
  {
    name: "items",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language)
      for (const item of billCatalogByLanguage[language]) {
        await addCatalogItem(page, language, item)
      }
      await shoot("items")
    },
  },
  {
    name: "split",
    async capture(page, language, shoot) {
      await completeOnboarding(page, language, "pos")
      const cart = splitCartByLanguage[language]
      for (const item of cart) {
        await addCatalogItem(page, language, item)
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
    shots: ["eet-intro", "eet-certificate", "eet-enable"],
    // The e2e export: its certificate picker hands over the mock server's
    // generated certificate, which a document chooser cannot be driven to.
    switchio: true,
    async capture(page, language, shoot) {
      const heading = (key: TranslationKey) =>
        page.getByRole("heading", { name: translate(language, key) })
      const button = (key: TranslationKey) =>
        page.getByRole("button", { name: translate(language, key) })
      await completeOnboarding(page, language)
      await page.goto("/settings/eet")
      await heading("settings.eet.setup.intro.title").waitFor()
      await shoot("eet-intro")

      await button("settings.eet.setup.intro.start").click()
      await heading("settings.eet.setup.login.title").waitFor()
      await button("settings.eet.setup.done").click()
      await heading("settings.eet.setup.activate.title").waitFor()
      await button("settings.eet.setup.done").click()
      await heading("settings.eet.setup.unit.title").waitFor()
      await page
        .getByRole("textbox", {
          name: translate(language, "settings.eet.establishment.label"),
        })
        .fill("24")
      await button("settings.eet.setup.unit.save").click()
      await heading("settings.eet.setup.certificate.title").waitFor()
      await shoot("eet-certificate")

      await button(
        "settings.eet.setup.certificate.where.thisDevice.title"
      ).click()
      await button("settings.eet.setup.phone.pick").click()
      await page.getByText("CZ1234567890.p12").waitFor()
      await page
        .getByLabel(
          translate(language, "settings.eet.certificate.password.label")
        )
        .fill("generated-e2e-password")
      await button("settings.eet.setup.phone.upload").click()
      await button("settings.eet.setup.result.continue").click()
      await page
        .getByText(translate(language, "settings.eet.setup.enable.verify.ok"))
        .waitFor()
      // Continue sat where the enable button now is: move off its hover fill.
      await page.mouse.move(0, 0)
      await page.waitForTimeout(300)
      await shoot("eet-enable")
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
