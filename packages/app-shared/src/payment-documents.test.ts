import { createIdFromString } from "@evolu/common"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import type { Money } from "@payky/core/modules/shared/money"
import type { PaymentDocumentsView } from "@payky/core/modules/tax-document/tax-document-utils"
import { describe, expect, test } from "vitest"
import { paykyBrand } from "./brand.ts"
import { formatMoney } from "./format-money.ts"
import { createTranslate } from "./i18n/translate.ts"
import { paymentDocumentNotices } from "./payment-documents.ts"

const t = createTranslate("en", paykyBrand)
const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId
const tablet = createIdFromString<"Device">("tablet") as DeviceId

const notices = (view: PaymentDocumentsView) =>
  paymentDocumentNotices({
    view,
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
    expect(
      notices({
        type: "waits",
        wait: { reason: "lineWithoutRate", lineNames: ["Dort", "Káva"] },
      })
    ).toEqual(["The document waits: no VAT rate on Dort, Káva.", outsideApp])
    expect(notices({ type: "waits", wait: { reason: "buyer" } })).toEqual([
      "The document waits: above 10 000 Kč it needs its buyer.",
      outsideApp,
    ])
  })

  test("says which device issues a document that is not issued yet, or that none does", () => {
    expect(notices({ type: "notIssuedYet", owner: till })).toEqual([
      "The document is issued by this device.",
    ])
    expect(notices({ type: "notIssuedYet", owner: phone })).toEqual([
      "This payment's document is issued by the device Owner's phone.",
    ])
    expect(notices({ type: "notIssuedYet", owner: tablet })).toEqual([
      "This payment's document is issued by another device.",
    ])
    expect(notices({ type: "notIssuedYet", owner: null })).toEqual([
      "This payment's document is issued by no device. Issue it outside the app.",
    ])
  })

  test("says a payment brought less than it asked", () => {
    expect(notices({ type: "broughtLess" })).toEqual([
      "The payment brought less than it asked, so no document was issued.",
    ])
  })
})
