import { createIdFromString, err, ok } from "@evolu/common"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { Money } from "@payky/core/modules/shared/money"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import type { RefundDocumentsView } from "@payky/core/modules/tax-document/tax-document-correction-utils"
import type { ItemNaming } from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import {
  type PaymentDocumentsView,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import {
  testAccountDocumentFacts,
  testPaymentDocumentFactsRow,
  testPolicyChanges,
} from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import { paykyBrand } from "./brand.ts"
import { formatMoney } from "./format-money.ts"
import { createTranslate } from "./i18n/translate.ts"
import {
  cancelRefusal,
  cashCorrectionNoticeKeys,
  chooseLineRates,
  documentInputRefusal,
  namedItemsRefusal,
  paymentDocumentNotices,
  paymentEetDue,
  pressBehindPermission,
  refundDocumentNotices,
  replaceReceiptRefusal,
} from "./payment-documents.ts"

const t = createTranslate("en", paykyBrand)
const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId
const tablet = createIdFromString<"Device">("tablet") as DeviceId

const issueHereFrom = TimestampMs(602_000)
const beforeIssueHere = new Date(issueHereFrom - 1)
const atIssueHere = new Date(issueHereFrom)

const notices = (
  view: PaymentDocumentsView,
  now = beforeIssueHere,
  reservedNumber: string | null = null
) =>
  paymentDocumentNotices({
    view,
    reservedNumber,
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
  standingDocuments: 1,
  unreadableDocuments: 0,
  moneyWithoutDocument: 0,
  surplusCorrections: [],
  eetNumberMismatches: [],
  owed: { type: "none" },
  receiptReplacement: { type: "none" },
  ...view,
})

const fiftyOfTheTiramisu: ItemNaming = {
  goods: 5_000,
  whole: [],
  left: [
    {
      itemId: "tiramisu",
      catalogItemId: null,
      name: "Tiramisu",
      quantity: 2,
      unitAmount: 20_000,
      amount: 40_000,
      discount: 0,
      taxRateId: null,
    },
  ],
}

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

  test("says how much arrived after the document, and nothing of a refund, which corrects the document itself", () => {
    expect(notices(issued({ moneyWithoutDocument: 15_500 }))).toEqual([
      expect.stringMatching(/155.*arrived after the document/u),
    ])
  })

  test("offers a tax document for a buyer after a receipt without one, with the 15 days", () => {
    expect(
      notices(
        issued({
          receiptReplacement: {
            type: "offered",
            receiptId: "receipt" as TaxDocumentId,
          },
        })
      )
    ).toEqual([
      "A buyer who asks for a tax document can still get one for this payment.",
      "A tax document is due within 15 days of the payment.",
    ])
  })

  test("sends a tax document the app cannot issue or correct after a receipt outside the app", () => {
    expect(
      notices(issued({ receiptReplacement: { type: "issueOutsideApp" } }))
    ).toEqual([
      "A tax document for this payment cannot be issued in the app. If a buyer asks for one, issue it outside the app.",
    ])
    expect(
      notices(issued({ receiptReplacement: { type: "correctOutsideApp" } }))
    ).toEqual([
      "A refund was corrected against the receipt a tax document replaced. Correct the tax document outside the app.",
    ])
  })

  test("the warning before a receipt without a buyer says a tax document can follow for a buyer", () => {
    expect(t("paymentDetail.taxDocument.withoutBuyer.warning")).toBe(
      "Without a buyer the guest gets a receipt that is not a tax document, though one can be issued for a buyer afterwards."
    )
  })

  test("says a payment has two documents and the surplus one is cancelled", () => {
    const document = { isCancellable: true } as Extract<
      PaymentDocumentsView,
      { type: "issued" }
    >["documents"][number]

    expect(
      notices(issued({ documents: [document, document], standingDocuments: 2 }))
    ).toEqual([
      "This payment has two documents. Both stand as issued. Cancel the surplus one.",
    ])
  })

  test("says the surplus one of two documents is corrected outside the app when neither can be cancelled here", () => {
    const document = { isCancellable: false } as Extract<
      PaymentDocumentsView,
      { type: "issued" }
    >["documents"][number]

    expect(
      notices(issued({ documents: [document, document], standingDocuments: 2 }))
    ).toEqual([
      "This payment has two documents. Both stand as issued, and neither can be cancelled here. Correct the surplus one outside the app.",
    ])
  })

  test("names a surplus corrective document and sends it outside the app, and says what the payment is owed once no document stands", () => {
    expect(
      notices(
        issued({
          standingDocuments: 0,
          surplusCorrections: ["B2XR-2027-000009"],
          owed: { type: "notIssuedYet", owner: phone, issueHereFrom },
        })
      )
    ).toEqual([
      "The corrective document B2XR-2027-000009 is a surplus: it corrects a refund or a cancel a second time, or more than its document listed. Correct it outside the app.",
      "This payment's document is issued by the device Owner's phone.",
    ])
  })

  test("says nothing of two documents once one of them is cancelled", () => {
    const document = {} as Extract<
      PaymentDocumentsView,
      { type: "issued" }
    >["documents"][number]

    expect(
      notices(issued({ documents: [document, document], standingDocuments: 1 }))
    ).toEqual([])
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
        wait: { reason: "identity", missing: ["registrationNumber", "city"] },
      })
    ).toEqual([
      "The document waits for the business identity: Company ID (IČO), Town.",
    ])
  })

  test("says what else a document waits for and that it must be issued outside the app", () => {
    const outsideApp =
      "This document cannot be issued in the app. Issue it outside the app."

    expect(
      notices({ type: "waits", wait: { reason: "items", naming: null } })
    ).toEqual([
      "The document waits: the items this payment paid must be named.",
      outsideApp,
    ])
  })

  test("says a document waits for its items, and never sends it outside the app while they can be named here", () => {
    expect(
      notices({
        type: "waits",
        wait: { reason: "items", naming: fiftyOfTheTiramisu },
      })
    ).toEqual([
      "The document waits: the items this payment paid must be named.",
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

  test("says money that brought no more than its tip brought less than it asked, and nothing more, since no document is owed", () => {
    expect(notices({ type: "broughtNoGoods" })).toEqual([
      "The payment brought less than it asked, so no document was issued.",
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
    expect(
      notices({ type: "broughtLess", naming: fiftyOfTheTiramisu })
    ).toEqual([
      "The payment brought less than it asked, so no document was issued.",
    ])
  })

  test("says short money whose items cannot be named here must be documented outside the app", () => {
    expect(notices({ type: "broughtLess", naming: null })).toEqual([
      "The payment brought less than it asked, so no document was issued.",
      "This document cannot be issued in the app. Issue it outside the app.",
    ])
  })

  test("names the number reserved for a document issued outside the app, which EET reports, so staff put it on the paper", () => {
    const outsideApp =
      "This document cannot be issued in the app. Issue it outside the app under number 2026-A-000007, which EET reports."

    expect(
      notices(
        { type: "waits", wait: { reason: "items", naming: null } },
        beforeIssueHere,
        "2026-A-000007"
      )
    ).toEqual([
      "The document waits: the items this payment paid must be named.",
      outsideApp,
    ])
    expect(
      notices(
        { type: "broughtLess", naming: null },
        beforeIssueHere,
        "2026-A-000007"
      )
    ).toEqual([
      "The payment brought less than it asked, so no document was issued.",
      outsideApp,
    ])
    expect(
      notices(
        { type: "broughtLess", naming: fiftyOfTheTiramisu },
        beforeIssueHere,
        "2026-A-000007"
      )
    ).toEqual([
      "The payment brought less than it asked, so no document was issued.",
    ])
  })

  test("says a document whose sale EET has under another number does not show that sale's POK, to be settled outside the app", () => {
    expect(
      notices(
        issued({
          eetNumberMismatches: [
            { number: "2026-B-000001", saleNumber: "2026-A-000001" },
          ],
        })
      )
    ).toEqual([
      "EET reported this payment's sale under number 2026-A-000001, but its document has number 2026-B-000001, so the document does not show the sale's POK. Sort it out outside the app.",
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

describe("pressBehindPermission", () => {
  const press = async (
    permitted: boolean,
    permission: "confirm" | "refund" = "confirm"
  ) => {
    const permissions: string[] = []
    const acted: string[] = []
    const pressed = await pressBehindPermission({
      permission,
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

  test("acts behind the permission it is given, asking it for the press's own action", async () => {
    expect(await press(true)).toEqual({
      permissions: ["confirm access.action.giveDocumentBuyer"],
      acted: ["saved the buyer"],
      pressed: "saved",
    })
    expect((await press(true, "refund")).permissions).toEqual([
      "refund access.action.giveDocumentBuyer",
    ])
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

describe("namedItemsRefusal", () => {
  test("says why named items were not saved, and nothing once they were", () => {
    const paymentId = createIdFromString<"Payment">("payment") as PaymentId

    expect(
      [
        err({ type: "UnreadableDocumentInput", paymentId } as const),
        err({ type: "MalformedItemChoice", paymentId } as const),
        err({ type: "NoItemsToName", paymentId } as const),
        err({ type: "ItemPaidByAnotherPayment", paymentId } as const),
        err({
          type: "NamedItemsDoNotAddUp",
          paymentId,
          stillToName: 5_000,
        } as const),
      ].map(namedItemsRefusal)
    ).toEqual([
      "paymentDetail.taxDocument.inputFromNewerApp",
      "app.saveFailed",
      "paymentDetail.taxDocument.items.noneToName",
      "paymentDetail.taxDocument.items.paidByAnotherPayment",
      "paymentDetail.taxDocument.items.doNotAddUp",
    ])
    expect(namedItemsRefusal(ok(null))).toBeUndefined()
  })
})

describe("cancelRefusal", () => {
  test("says a document that can no longer be cancelled is not cancelled, and nothing once it was", () => {
    const documentId = createIdFromString<"TaxDocument">(
      "document"
    ) as TaxDocumentId

    expect(
      cancelRefusal(
        err({ type: "DocumentNotCancellable", documentId } as const)
      )
    ).toBe("paymentDetail.taxDocument.notCancellable")
    expect(cancelRefusal(ok(documentId))).toBeUndefined()
  })
})

describe("replaceReceiptRefusal", () => {
  test("says a receipt that can no longer be replaced is not, that an input of a newer app cannot be changed here, and nothing once the tax document was issued", () => {
    const receiptId = createIdFromString<"TaxDocument">(
      "receipt"
    ) as TaxDocumentId
    const paymentId = createIdFromString<"Payment">("payment") as PaymentId

    expect(
      [
        err({ type: "ReceiptNotReplaceable", receiptId } as const),
        err({ type: "UnreadableDocumentInput", paymentId } as const),
      ].map(replaceReceiptRefusal)
    ).toEqual([
      "paymentDetail.taxDocument.afterReceipt.notReplaceable",
      "paymentDetail.taxDocument.inputFromNewerApp",
    ])
    expect(t("paymentDetail.taxDocument.afterReceipt.notReplaceable")).toBe(
      "A tax document can no longer replace this receipt."
    )
    expect(replaceReceiptRefusal(ok(receiptId))).toBeUndefined()
  })
})

describe("refundDocumentNotices", () => {
  const refundNotices = (view: RefundDocumentsView, now = beforeIssueHere) =>
    refundDocumentNotices({
      view,
      now,
      thisDevice: till,
      deviceNames: new Map([[phone, "Owner's phone"]]),
      t,
    })

  test("says a refund an older app recorded can be corrected here unless its document was corrected outside the app", () => {
    expect(refundNotices({ type: "offered" })).toEqual([
      "This refund was recorded before the app issued corrective documents. Issue one here unless its document was already corrected outside the app.",
    ])
  })

  test("says which device issues a refund's corrective document, and that it did not once issue here is offered", () => {
    expect(
      refundNotices({ type: "notIssuedYet", owner: phone, issueHereFrom })
    ).toEqual([
      "This refund's corrective document is issued by the device Owner's phone.",
    ])
    expect(
      refundNotices(
        { type: "notIssuedYet", owner: null, issueHereFrom },
        atIssueHere
      )
    ).toEqual([
      "This refund's corrective document was not issued by any device.",
    ])
  })

  test("names a refund's surplus corrective document and sends it outside the app", () => {
    expect(
      refundNotices({
        type: "issued",
        documents: [],
        unreadableDocuments: 0,
        surplusCorrections: ["B2XR-2027-000009"],
      })
    ).toEqual([
      "The corrective document B2XR-2027-000009 is a surplus: it corrects a refund or a cancel a second time, or more than its document listed. Correct it outside the app.",
    ])
  })

  test("says nothing beside a corrective document, or for a refund that corrects nothing", () => {
    expect(
      refundNotices({
        type: "issued",
        documents: [],
        unreadableDocuments: 0,
        surplusCorrections: [],
      })
    ).toEqual([])
    expect(refundNotices({ type: "none" })).toEqual([])
  })
})

describe("paymentEetDue", () => {
  const facts = toPaymentDocumentFacts(
    testPaymentDocumentFactsRow(),
    testAccountDocumentFacts()
  )
  const eet = (policy: "always" | "never", enabledAt = TimestampMs(0)) => ({
    enabledAt,
    policies: testPolicyChanges([{ group: "all", policy }]),
  })

  test("is due for a payment EET covers and its group's policy reports, as the EET job decides it", () => {
    expect(paymentEetDue(facts, eet("always"))).toBe(true)
  })

  test("is not due while EET is off, for a payment before EET was switched on, or a group EET never reports", () => {
    expect(paymentEetDue(facts, undefined)).toBe(false)
    expect(paymentEetDue(facts, { ...eet("always"), enabledAt: null })).toBe(
      false
    )
    expect(
      paymentEetDue(facts, eet("always", TimestampMs(Number.MAX_SAFE_INTEGER)))
    ).toBe(false)
    expect(paymentEetDue(facts, eet("never"))).toBe(false)
  })
})

describe("cashCorrectionNoticeKeys", () => {
  const documentFacts = toPaymentDocumentFacts(
    testPaymentDocumentFactsRow(),
    testAccountDocumentFacts()
  )
  const notYet: PaymentDocumentsView = {
    type: "notIssuedYet",
    owner: null,
    issueHereFrom: null,
  }
  const keys = (
    view: PaymentDocumentsView,
    eet: { readonly card: MethodPolicy; readonly cash: MethodPolicy } | null,
    hasEetSale = false,
    facts = documentFacts
  ) =>
    cashCorrectionNoticeKeys({
      view,
      facts,
      eet:
        eet === null
          ? undefined
          : {
              enabledAt: TimestampMs(0),
              policies: testPolicyChanges([
                { group: "card", policy: eet.card },
                { group: "cash", policy: eet.cash },
              ]),
            },
      hasEetSale,
    }).map((key) => key.replace("paymentDetail.cashCorrection.", ""))

  test("says what the correction leaves of the document", () => {
    expect(keys(notYet, null)).toEqual(["documentNotYet"])
    expect(keys({ type: "declined", group: "card" }, null)).toEqual([
      "documentNone",
    ])
    expect(keys({ type: "none" }, null)).toEqual([])
  })

  test("says nothing changes in EET, also for a sale it has while its policy is never", () => {
    expect(keys(notYet, { card: "always", cash: "always" })).toContain(
      "eetUnchanged"
    )
    expect(keys(notYet, { card: "never", cash: "never" })).toContain(
      "eetUnchanged"
    )
    expect(keys(notYet, { card: "never", cash: "always" }, true)).toContain(
      "eetUnchanged"
    )
  })

  test("leaves a payment only cash's policy reports to staff, also when its document is still to come and cash's would not", () => {
    const expected = ["documentNotYet", "eetByHand"]
    expect(keys(notYet, { card: "never", cash: "always" })).toEqual(expected)
    const cashUndocumented = toPaymentDocumentFacts(
      testPaymentDocumentFactsRow(),
      testAccountDocumentFacts({
        documentPolicies: testPolicyChanges([
          { group: "card", policy: "always" },
          { group: "cash", policy: "never" },
        ]),
      })
    )
    expect(
      keys(notYet, { card: "never", cash: "always" }, false, cashUndocumented)
    ).toEqual(expected)
  })
})
