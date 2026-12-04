import { createIdFromString, err, ok } from "@evolu/common"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { Money } from "@payky/core/modules/shared/money"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import type { PaymentDocumentsView } from "@payky/core/modules/tax-document/tax-document-utils"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { describe, expect, test } from "vitest"
import { paykyBrand } from "./brand.ts"
import { formatMoney } from "./format-money.ts"
import { createTranslate } from "./i18n/translate.ts"
import {
  chooseLineRates,
  documentInputRefusal,
  paymentDocumentNotices,
  pressBehindConfirm,
} from "./payment-documents.ts"

const t = createTranslate("en", paykyBrand)
const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId
const tablet = createIdFromString<"Device">("tablet") as DeviceId

const issueHereFrom = TimestampMs(602_000)
const beforeIssueHere = new Date(issueHereFrom - 1)
const atIssueHere = new Date(issueHereFrom)

const notices = (view: PaymentDocumentsView, now = beforeIssueHere) =>
  paymentDocumentNotices({
    view,
    now,
    thisDevice: till,
    deviceNames: new Map([[phone, "Owner's phone"]]),
    t,
    formatMoney: (money: Money) => formatMoney(money, "en"),
  })

const issued = (
  view: Partial<Extract<PaymentDocumentsView, { type: "issued" }>>
): PaymentDocumentsView => ({
  type: "issued",
  documents: [],
  unreadableDocuments: 0,
  moneyWithoutDocument: 0,
  refundNeedsCorrection: false,
  ...view,
})

const notIssuedYet = (owner: DeviceId | null): PaymentDocumentsView => ({
  type: "notIssuedYet",
  owner,
  issueHereFrom,
})

describe("paymentDocumentNotices", () => {
  test("says nothing beside a single document nothing happened to", () => {
    expect(notices(issued({}))).toEqual([])
    expect(notices({ type: "none" })).toEqual([])
  })

  test("says how much arrived after the document and that a refund of goods needs a correction outside the app", () => {
    expect(
      notices(
        issued({ moneyWithoutDocument: 15_500, refundNeedsCorrection: true })
      )
    ).toEqual([
      expect.stringMatching(/155.*arrived after the document/u),
      "Where the refund returned goods, correct this document outside the app within 15 days of the refund.",
    ])
  })

  test("says a payment has two documents and the surplus one is corrected outside the app", () => {
    const document = {} as Extract<
      PaymentDocumentsView,
      { type: "issued" }
    >["documents"][number]

    expect(notices(issued({ documents: [document, document] }))).toEqual([
      "This payment has two documents. Both stand as issued. Correct the surplus one outside the app.",
    ])
  })

  test("says a document cannot be read by this version of the app", () => {
    expect(notices(issued({ unreadableDocuments: 1 }))).toEqual([
      "A document of this payment cannot be read by this version of the app. Update the app.",
    ])
  })

  test("names the missing identity values, which the merchant fills in the app", () => {
    expect(
      notices({
        type: "waits",
        wait: { reason: "identity", missing: ["ico", "seatTown"] },
      })
    ).toEqual(["The document waits for the business identity: IČO, Town."])
  })

  test("says what else a document waits for and that it must be issued outside the app", () => {
    const outsideApp =
      "This document cannot be issued in the app. Issue it outside the app."

    expect(notices({ type: "waits", wait: { reason: "items" } })).toEqual([
      "The document waits: the items this payment paid must be named.",
      outsideApp,
    ])
  })

  test("says a document above 10 000 Kč waits for its buyer and is due within 15 days, and never sends it outside the app", () => {
    expect(notices({ type: "waits", wait: { reason: "buyer" } })).toEqual([
      "The document waits: above 10 000 Kč it needs its buyer.",
      "A tax document is due within 15 days of the payment.",
    ])
  })

  test("names the lines a document waits for a rate on, and never sends it outside the app", () => {
    expect(
      notices({
        type: "waits",
        wait: {
          reason: "lineWithoutRate",
          lines: [
            { itemId: "dort", name: "Dort" },
            { itemId: "kava", name: "Káva" },
          ],
        },
      })
    ).toEqual(["The document waits: no VAT rate on Dort, Káva."])
  })

  test("says which device issues a document that is not issued yet, or that none does", () => {
    expect(notices(notIssuedYet(till))).toEqual([
      "The document is issued by this device.",
    ])
    expect(notices(notIssuedYet(phone))).toEqual([
      "This payment's document is issued by the device Owner's phone.",
    ])
    expect(notices(notIssuedYet(tablet))).toEqual([
      "This payment's document is issued by another device.",
    ])
    expect(notices(notIssuedYet(null))).toEqual([
      "No device issues this payment's document by itself. Issue it here once the app offers it.",
    ])
  })

  test("says which device has not issued a document once it can be issued here, and never sends it outside the app", () => {
    expect(notices(notIssuedYet(till), atIssueHere)).toEqual([
      "The document was not issued by this device.",
    ])
    expect(notices(notIssuedYet(phone), atIssueHere)).toEqual([
      "This payment's document was not issued by the device Owner's phone.",
    ])
    expect(notices(notIssuedYet(tablet), atIssueHere)).toEqual([
      "This payment's document was not issued by the device that should issue it.",
    ])
    expect(notices(notIssuedYet(null), atIssueHere)).toEqual([
      "This payment's document was not issued by any device.",
    ])
  })

  test("says a payment brought less than it asked", () => {
    expect(notices({ type: "broughtLess" })).toEqual([
      "The payment brought less than it asked, so no document was issued.",
    ])
  })
})

describe("chooseLineRates", () => {
  const standard = createIdFromString<"TaxRate">("standard") as TaxRateId
  const lines = [
    { itemId: "dort", name: "Dort" },
    { itemId: null, name: "Zboží a služby" },
  ]

  const choose = ({
    permitted = true,
    answers = [standard, standard],
  }: {
    readonly permitted?: boolean
    readonly answers?: ReadonlyArray<TaxRateId | null>
  } = {}) => {
    const asked: string[] = []
    const permissions: string[] = []
    const chosen = chooseLineRates({
      lines,
      require: async (permission, action) => {
        permissions.push(`${permission} ${action}`)
        return permitted
      },
      askTaxRate: async (prompt) => {
        asked.push(prompt.description)
        return answers[asked.length - 1] ?? null
      },
      t,
    })
    return { chosen, asked, permissions }
  }

  test("asks the rate of each line without one, behind the confirm permission", async () => {
    const { chosen, asked, permissions } = choose()

    expect(await chosen).toEqual([
      { itemId: "dort", taxRateId: standard },
      { itemId: null, taxRateId: standard },
    ])
    expect(permissions).toEqual(["confirm access.action.giveDocumentRates"])
    expect(asked).toEqual([
      "Dort was sold without a VAT rate. Choose the rate the document lists it at.",
      "Zboží a služby was sold without a VAT rate. Choose the rate the document lists it at.",
    ])
  })

  test("a device without the permission is asked for no rate and gives none", async () => {
    const { chosen, asked } = choose({ permitted: false })

    expect(await chosen).toBeNull()
    expect(asked).toEqual([])
  })

  test("gives no rate when staff cancels the question of one line", async () => {
    const { chosen, asked } = choose({ answers: [standard, null] })

    expect(await chosen).toBeNull()
    expect(asked).toHaveLength(2)
  })
})

describe("pressBehindConfirm", () => {
  const press = async (permitted: boolean) => {
    const permissions: string[] = []
    const acted: string[] = []
    const pressed = await pressBehindConfirm({
      require: async (permission, action) => {
        permissions.push(`${permission} ${action}`)
        return permitted
      },
      action: "access.action.giveDocumentBuyer",
      act: async () => {
        acted.push("saved the buyer")
        return "saved"
      },
    })
    return { permissions, acted, pressed }
  }

  test("acts behind the confirm permission, asking it for the press's own action", async () => {
    expect(await press(true)).toEqual({
      permissions: ["confirm access.action.giveDocumentBuyer"],
      acted: ["saved the buyer"],
      pressed: "saved",
    })
  })

  test("a device without the permission does not act", async () => {
    expect(await press(false)).toEqual({
      permissions: ["confirm access.action.giveDocumentBuyer"],
      acted: [],
      pressed: null,
    })
  })
})

describe("documentInputRefusal", () => {
  test("says a document started in a newer version of the app cannot be changed here, and nothing once the input was given", () => {
    const paymentId = createIdFromString<"Payment">("payment") as PaymentId

    expect(
      documentInputRefusal(
        err({ type: "UnreadableDocumentInput", paymentId } as const)
      )
    ).toBe("paymentDetail.taxDocument.inputFromNewerApp")
    expect(t("paymentDetail.taxDocument.inputFromNewerApp")).toBe(
      "This document was started in a newer version of Payky. Update the app to change it."
    )
    expect(documentInputRefusal(ok(null))).toBeUndefined()
  })
})
