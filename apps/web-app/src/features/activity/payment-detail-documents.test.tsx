// @vitest-environment jsdom
import {
  createIdFromString,
  sqliteFalse,
  sqliteTrue,
  testCreateRun,
} from "@evolu/common"
import { paymentDocumentsQueries } from "@payky/app-shared/payment-documents"
import {
  createEetTestContext,
  createTestPayment,
  settleInCash,
} from "@payky/core/modules/eet/eet-test-fixtures"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { RefundId } from "@payky/core/modules/refund/refund-types"
import { runMutationWithCompletion } from "@payky/core/modules/shared/evolu-utils"
import {
  NumberingCodeIndex,
  NumberingPeriod,
} from "@payky/core/modules/shared/numbering"
import {
  NonNegativeInteger,
  TimestampMs,
} from "@payky/core/modules/shared/schema"
import {
  cancelSurplusDocument,
  issueTaxDocument,
  loadDocumentsOverview,
} from "@payky/core/modules/tax-document/tax-document-actions"
import { createTaxDocumentId } from "@payky/core/modules/tax-document/tax-document-number-utils"
import { taxDocumentsByPaymentIdQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import {
  documentMarksAt,
  TaxDocumentInputJson,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import { createTestDeviceAccountDep } from "@payky/core/testing/background-jobs"
import { issueDocuments } from "@payky/core/testing/documents"
import {
  testAccountDocumentFacts,
  testCorrectiveDocumentContent,
  testDocumentContent,
  testEetReport,
  testFactsRowClaim,
  testIssuedDocumentRow,
  testNonPayerDocumentContent,
  testPaymentDocumentFactsRow,
  testPhone,
  testReceiptWithoutBuyerContent,
  testTaxDocumentReplacingReceiptContent,
  testTill,
  testTransactionId,
} from "@payky/core/testing/tax-documents"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { PaymentDetailDocuments } from "./payment-detail-documents.tsx"
import { PaymentDocumentMark } from "./payment-document-mark.tsx"

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const payment = testPaymentDocumentFactsRow()
const [
  documentsQuery,
  factsQuery,
  salesQuery,
  reversalsQuery,
  legalEntityQuery,
  establishmentQuery,
  settingsQuery,
  taxRatesQuery,
  devicesQuery,
  documentPoliciesQuery,
  ,
  ,
  reservedNumberQuery,
] = paymentDocumentsQueries(payment.id)

const state = vi.hoisted(() => ({
  rows: new Map<unknown, ReadonlyArray<unknown>>(),
  account: { device: { id: "" }, demo: null as string | null },
  seenDue: new Map<string, number>(),
  now: new Date(0),
  permitted: true,
  asked: [] as string[],
  questions: [] as string[],
  actions: 0,
}))

vi.mock("jotai", () => ({
  useAtomValue: () => state.account,
  useSetAtom: () => () => undefined,
}))
vi.mock("@/hooks/use-access.ts", () => ({
  useRequirePermission: () => ({
    require: async (permission: string, action: string) => {
      state.asked.push(`${permission} ${action}`)
      return state.permitted
    },
  }),
}))
vi.mock("@/hooks/use-run-toast.ts", () => ({
  useRunToast: () => async () => {
    state.actions += 1
    return true
  },
}))
vi.mock("@/hooks/use-confirm-dialog.ts", () => ({
  useConfirmDialog: () => async (options: { readonly description: string }) => {
    state.questions.push(options.description)
    return true
  },
}))
vi.mock("@/hooks/use-app-run.ts", () => ({ useAppRun: () => () => undefined }))
vi.mock("@/atoms/account.ts", () => ({ accountAtom: {} }))
vi.mock("@payky/app-shared/tax-rate-prompt", () => ({ askTaxRateAtom: {} }))
vi.mock("@/hooks/use-locale.ts", () => ({ useLocale: () => "cs-CZ" }))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string>) =>
      params === undefined ? key : `${key} ${Object.values(params).join(" ")}`,
  }),
}))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: (query: unknown) => ({ data: state.rows.get(query) ?? [] }),
}))
vi.mock("@/hooks/use-seen-due-documents.ts", () => ({
  useSeenDueDocuments: () => state.seenDue,
}))
vi.mock("@/atoms/seen-due-documents.ts", () => ({ seenDueDocumentsStore: {} }))
vi.mock("@payky/app-shared/use-now", () => ({ useNow: () => state.now }))

const show = ({
  documents = [],
  facts = payment,
  sales = [],
  reversals = [],
  account = testAccountDocumentFacts(),
  reservedNumber,
  showsEetCode = true,
}: {
  readonly documents?: ReadonlyArray<unknown>
  readonly facts?: typeof payment
  readonly sales?: ReadonlyArray<unknown>
  readonly reversals?: ReadonlyArray<unknown>
  readonly account?: ReturnType<typeof testAccountDocumentFacts>
  readonly reservedNumber?: string
  readonly showsEetCode?: boolean
} = {}): string => {
  state.rows = new Map<unknown, ReadonlyArray<unknown>>([
    [documentsQuery, documents],
    [factsQuery, [facts]],
    [salesQuery, sales],
    [reversalsQuery, reversals],
    [legalEntityQuery, [account.legalEntity]],
    [
      establishmentQuery,
      account.establishment === undefined ? [] : [account.establishment],
    ],
    [
      settingsQuery,
      [
        {
          ...account.settings,
          documentShowsEetCode: showsEetCode ? sqliteTrue : sqliteFalse,
        },
      ],
    ],
    [taxRatesQuery, account.taxRates],
    [devicesQuery, [{ id: testPhone, name: "Owner's phone" }]],
    [documentPoliciesQuery, account.documentPolicies],
    [
      reservedNumberQuery,
      reservedNumber === undefined ? [] : [{ number: reservedNumber }],
    ],
  ])
  return renderToStaticMarkup(
    <PaymentDetailDocuments paymentId={payment.id as PaymentId} />
  ).replace(/[  ]/gu, " ")
}

const payersDocument = testIssuedDocumentRow(testDocumentContent())
const outsideApp = "paymentDetail.taxDocument.outsideApp"

describe("PaymentDetailDocuments", () => {
  beforeEach(() => {
    state.account = { device: { id: testTill }, demo: null }
    state.seenDue = new Map()
    state.now = new Date(0)
    state.permitted = true
    state.asked = []
    state.questions = []
    state.actions = 0
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
  })

  it("shows a document with its heading, number, date of issue, lines, recap and totals", () => {
    const card = show({ documents: [payersDocument] })

    for (const text of [
      "Zjednodušený daňový doklad",
      "K7QM-2027-000042",
      "15. 3. 2027 9:05",
      "Lípa Gastro s.r.o.",
      "DIČ: CZ25596641",
      "1× Espresso",
      "2× Croissant",
      "53,72",
      "11,28",
      "80,36",
      "9,64",
      "155,00 Kč",
      "Zaplaceno",
      "kartou",
    ]) {
      expect(card).toContain(text)
    }
    expect(card).not.toContain("paymentDetail.taxDocument.two")
    expect(card).not.toContain("EET POK")
  })

  it("shows the EET code of the sale that reports the document's settlement once it is confirmed", () => {
    const card = show({
      documents: [payersDocument],
      sales: [
        {
          accountTransactionId: testTransactionId("card"),
          extraFrom: null,
          ...testEetReport({ pok: "pok-of-the-settlement" }),
        },
        {
          accountTransactionId: testTransactionId("transfer"),
          extraFrom: 0,
          ...testEetReport({ pok: "pok-of-extra-money" }),
        },
      ],
    })

    expect(card).toContain("pok-of-the-settlement")
    expect(card).not.toContain("pok-of-extra-money")
  })

  it("shows no EET code while documents do not show it", () => {
    const card = show({
      documents: [payersDocument],
      sales: [
        {
          accountTransactionId: testTransactionId("card"),
          extraFrom: null,
          ...testEetReport({ pok: "pok-of-the-settlement" }),
        },
      ],
      showsEetCode: false,
    })

    expect(card).not.toContain("pok-of-the-settlement")
    expect(card).not.toContain("EET")
  })

  it("shows a document another device issued as that device issued it", () => {
    const card = show({
      documents: [
        testIssuedDocumentRow(
          testNonPayerDocumentContent({ number: "3F8Z-2027-000007" }),
          testPhone
        ),
      ],
    })

    expect(card).toContain("Doklad o zaplacení")
    expect(card).toContain("3F8Z-2027-000007")
    expect(card).toContain("Neplátce DPH")
    expect(card).not.toContain("DIČ")
  })

  it("shows both documents of a payment, says it has two and offers to cancel each", () => {
    const card = show({
      documents: [
        payersDocument,
        testIssuedDocumentRow(
          testDocumentContent({ number: "3F8Z-2027-000007" }),
          testPhone
        ),
      ],
    })

    expect(card).toContain("K7QM-2027-000042")
    expect(card).toContain("3F8Z-2027-000007")
    expect(card).toContain("paymentDetail.taxDocument.two")
    expect(card.match(/paymentDetail\.taxDocument\.cancel</gu)).toHaveLength(2)
  })

  it("asks for the refund permission and a confirmation naming the document before it cancels, and two presses cancel once", async () => {
    show({
      documents: [
        payersDocument,
        testIssuedDocumentRow(
          testDocumentContent({ number: "3F8Z-2027-000007" }),
          testPhone
        ),
      ],
    })
    const container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <PaymentDetailDocuments paymentId={payment.id as PaymentId} />
      )
    })
    const [cancel] = [...container.querySelectorAll("button")].filter(
      (button) => button.textContent === "paymentDetail.taxDocument.cancel"
    )
    if (cancel === undefined) throw new Error("No cancel to press.")

    await act(async () => {
      cancel.click()
      cancel.click()
    })

    expect(state.asked).toEqual(["refund access.action.cancelSurplusDocument"])
    expect(state.questions).toEqual([
      "paymentDetail.taxDocument.cancelConfirm.description K7QM-2027-000042",
    ])
    expect(state.actions).toBe(1)
    await act(async () => {
      root.unmount()
    })
  })

  it("a device without the refund permission cancels nothing", async () => {
    state.permitted = false
    show({
      documents: [
        payersDocument,
        testIssuedDocumentRow(
          testDocumentContent({ number: "3F8Z-2027-000007" }),
          testPhone
        ),
      ],
    })
    const container = document.body.appendChild(document.createElement("div"))
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <PaymentDetailDocuments paymentId={payment.id as PaymentId} />
      )
    })
    const [cancel] = [...container.querySelectorAll("button")].filter(
      (button) => button.textContent === "paymentDetail.taxDocument.cancel"
    )

    await act(async () => {
      cancel?.click()
    })

    expect(state.asked).toEqual(["refund access.action.cancelSurplusDocument"])
    expect(state.questions).toEqual([])
    expect(state.actions).toBe(0)
    await act(async () => {
      root.unmount()
    })
  })

  it("after the cancel shows all three documents, no longer says the payment has two and offers no other cancel", () => {
    const duplicate = testIssuedDocumentRow(
      testDocumentContent({ number: "3F8Z-2027-000007" }),
      testPhone
    )
    const card = show({
      documents: [
        payersDocument,
        duplicate,
        testIssuedDocumentRow(
          testCorrectiveDocumentContent({
            number: "3F8Z-2027-000008",
            originalNumber: "3F8Z-2027-000007",
            reason: "duplicate",
            refundMethod: null,
            total: -15_500,
          }),
          testPhone,
          { originalDocumentId: duplicate.id }
        ),
      ],
    })

    expect(card).toContain("K7QM-2027-000042")
    expect(card).toContain("3F8Z-2027-000007")
    expect(card).toContain("3F8Z-2027-000008")
    expect(card).toContain("Duplicitní doklad")
    expect(card).not.toContain("paymentDetail.taxDocument.two")
    expect(card).not.toContain("paymentDetail.taxDocument.cancel<")
  })

  it("lists a refund's corrective document under the document it corrects, with the reversal's EET code and never the sale's", () => {
    const refundId = createIdFromString<"Refund">("croissant") as RefundId
    const card = show({
      documents: [
        payersDocument,
        testIssuedDocumentRow(testCorrectiveDocumentContent(), testPhone, {
          refundId,
          originalDocumentId: payersDocument.id,
        }),
      ],
      sales: [
        {
          accountTransactionId: testTransactionId("card"),
          extraFrom: null,
          ...testEetReport({ pok: "pok-of-the-sale" }),
        },
      ],
      reversals: [
        { ...testEetReport({ pok: "pok-of-the-reversal" }), refundId },
      ],
    })

    expect(card.indexOf("Opravný daňový doklad")).toBeGreaterThan(
      card.indexOf("K7QM-2027-000042")
    )
    expect(card).toContain("K7QM-2027-000045")
    expect(card).toContain("-45,00")
    expect(card).toContain("Rozdíl celkem")
    expect(card.match(/pok-of-the-sale/gu)).toHaveLength(1)
    expect(card).toContain("pok-of-the-reversal")
    expect(card).not.toContain("paymentDetail.taxDocument.cancel<")
  })

  it("says a document cannot be read by this version of the app, and never that it is not issued", () => {
    const card = show({
      documents: [{ ...payersDocument, contentJson: '{"kind":"future"}' }],
    })

    expect(card).toContain("paymentDetail.taxDocument.unreadable")
    expect(card).not.toContain("paymentDetail.taxDocument.issuedBy")
  })

  it("says how much money arrived after the document", () => {
    const card = show({
      documents: [payersDocument],
      facts: testPaymentDocumentFactsRow({
        claims: [
          testFactsRowClaim("card"),
          testFactsRowClaim("transfer", { claimedAt: 3_000 }),
        ],
      }),
    })

    expect(card).toMatch(/paymentDetail\.taxDocument\.moneyAfter 120,00 Kč/u)
  })

  it("names the identity value a document waits for", () => {
    const card = show({
      account: testAccountDocumentFacts({ registrationNumber: null }),
    })

    expect(card).toContain(
      "paymentDetail.taxDocument.wait.identity settings.documents.registrationNumber"
    )
    expect(card).not.toContain(outsideApp)
  })

  it("names the line without a rate and offers to choose its rate, never outside the app", () => {
    const card = show({
      facts: testPaymentDocumentFactsRow({ keypadTaxRateId: null }),
      account: testAccountDocumentFacts({ vatPayer: true }),
    })

    expect(card).toContain(
      "paymentDetail.taxDocument.wait.lineWithoutRate Zboží a služby"
    )
    expect(card).toContain("paymentDetail.taxDocument.chooseRates")
    expect(card).not.toContain(outsideApp)
  })

  it("asks a document above 10 000 Kč for its buyer, says it is due within 15 days and offers to issue without one with its warning, never outside the app", () => {
    const card = show({
      facts: testPaymentDocumentFactsRow({
        amount: NonNegativeInteger(1_240_000),
        claims: [testFactsRowClaim("card", { amount: 1_240_000 })],
      }),
      account: testAccountDocumentFacts({ vatPayer: true }),
    })

    for (const text of [
      "paymentDetail.taxDocument.wait.buyer",
      "paymentDetail.taxDocument.dueWithin15Days",
      "paymentDetail.taxDocument.buyer.registrationNumber",
      "paymentDetail.taxDocument.buyer.name",
      "paymentDetail.taxDocument.buyer.address",
      "paymentDetail.taxDocument.buyer.vatNumber",
      "paymentDetail.taxDocument.buyer.save",
      "paymentDetail.taxDocument.withoutBuyer.warning",
      "paymentDetail.taxDocument.withoutBuyer.issue",
    ]) {
      expect(card).toContain(text)
    }
    expect(card).not.toContain(outsideApp)
    expect(card).not.toContain("paymentDetail.taxDocument.chooseRates")
  })

  it("shows a full tax document with its buyer and each line's unit price without VAT", () => {
    const card = show({
      documents: [
        testIssuedDocumentRow(
          testDocumentContent({
            kind: "fullTaxDocument",
            buyer: {
              name: "Firma a.s.",
              address: "Dlouhá 1, 110 00 Praha 1",
              vatNumber: "CZ12345678",
            },
            lines: testDocumentContent().lines.map((line) => ({
              ...line,
              unitAmountWithoutVat: 5_372,
            })),
          })
        ),
      ],
    })

    for (const text of [
      "Daňový doklad",
      "Odběratel:",
      "Firma a.s.",
      "Dlouhá 1, 110 00 Praha 1",
      "DIČ: CZ12345678",
      "bez DPH 53,72 za kus",
    ]) {
      expect(card).toContain(text)
    }
  })

  it("shows a receipt without a buyer as not a tax document, without any rate or VAT", () => {
    const card = show({
      documents: [
        testIssuedDocumentRow(
          testNonPayerDocumentContent({
            kind: "receiptWithoutBuyer",
            seller: testDocumentContent().seller,
          })
        ),
      ],
    })

    expect(card).toContain("Doklad o zaplacení")
    expect(card).toContain("Není daňovým dokladem")
    expect(card).not.toContain("DPH 21")
    expect(card).not.toContain("Základ")
  })

  it("says the items of a payment of part of its bill must be named, outside the app", () => {
    const card = show({
      facts: testPaymentDocumentFactsRow({
        billId: "bill" as NonNullable<(typeof payment)["billId"]>,
      }),
    })

    expect(card).toContain("paymentDetail.taxDocument.wait.items")
    expect(card).toContain(outsideApp)
  })

  it("names the number reserved for a document issued outside the app, so staff put it on the paper", () => {
    const card = show({
      facts: testPaymentDocumentFactsRow({
        billId: "bill" as NonNullable<(typeof payment)["billId"]>,
      }),
      reservedNumber: "2026-A-000007",
    })

    expect(card).toContain(
      "paymentDetail.taxDocument.outsideAppUnder 2026-A-000007"
    )
  })

  it("offers to name what a payment that brought less paid, never outside the app, and no longer once its document is issued", () => {
    const broughtLess = testPaymentDocumentFactsRow({
      claims: [testFactsRowClaim("transfer", { amount: 3_000, kind: "iban" })],
    })
    const card = show({ facts: broughtLess })

    expect(card).toContain("paymentDetail.taxDocument.broughtLess")
    expect(card).toContain("paymentDetail.taxDocument.items.title 30,00 Kč")
    expect(card).toContain(
      "paymentDetail.taxDocument.items.amount Zboží a služby"
    )
    expect(card).not.toContain(outsideApp)
    expect(
      show({ facts: broughtLess, documents: [payersDocument] })
    ).not.toContain("paymentDetail.taxDocument.items.title")
  })

  it("says which device issues a document its owner has not issued yet", () => {
    const matchedByTheApp = [testFactsRowClaim("transfer", { deviceId: null })]

    expect(show()).toContain("paymentDetail.taxDocument.issuedBy.thisDevice")
    expect(
      show({
        facts: testPaymentDocumentFactsRow({
          deviceId: testPhone,
          claims: matchedByTheApp,
        }),
      })
    ).toContain("paymentDetail.taxDocument.issuedBy.device Owner&#x27;s phone")
  })

  it("says no device issues the document of a payment the CLI created", () => {
    expect(
      show({
        facts: testPaymentDocumentFactsRow({
          deviceId: null,
          claims: [testFactsRowClaim("transfer", { deviceId: null })],
        }),
      })
    ).toContain("paymentDetail.taxDocument.issuedBy.noDevice")
  })

  it("offers to issue here 10 minutes after the settlement, naming the device that has not issued, and not before", () => {
    const facts = testPaymentDocumentFactsRow({
      deviceId: testPhone,
      claims: [testFactsRowClaim("transfer", { deviceId: null })],
    })
    state.seenDue = new Map([[facts.id, 2_000]])

    state.now = new Date(2_000 + 10 * 60 * 1000 - 1)
    const before = show({ facts })
    expect(before).toContain(
      "paymentDetail.taxDocument.issuedBy.device Owner&#x27;s phone"
    )
    expect(before).not.toContain("paymentDetail.taxDocument.issueHere")

    state.now = new Date(2_000 + 10 * 60 * 1000)
    const after = show({ facts })
    expect(after).toContain(
      "paymentDetail.taxDocument.notIssuedBy.device Owner&#x27;s phone"
    )
    expect(after).toContain("paymentDetail.taxDocument.issueHere")
  })

  it("offers nothing on a device that has not seen the document due yet", () => {
    state.now = new Date(60 * 60 * 1000)

    const card = show()
    expect(card).toContain("paymentDetail.taxDocument.issuedBy.thisDevice")
    expect(card).not.toContain("paymentDetail.taxDocument.issueHere")
  })

  it("says a payment brought less than it asked", () => {
    expect(
      show({
        facts: testPaymentDocumentFactsRow({
          claims: [testFactsRowClaim("card", { amount: 3_000 })],
        }),
      })
    ).toContain("paymentDetail.taxDocument.broughtLess")
  })

  describe("after a receipt without a buyer", () => {
    const afterReceipt = "paymentDetail.taxDocument.afterReceipt"
    const partyOf25000 = testPaymentDocumentFactsRow({
      amount: NonNegativeInteger(2_500_000),
      claims: [testFactsRowClaim("card", { amount: 2_500_000 })],
      inputJson: z.encode(TaxDocumentInputJson, {
        deviceId: testPhone,
        givenAt: TimestampMs(2_500),
        lineRates: [],
        buyer: "none",
      }),
    })
    const vatPayer = testAccountDocumentFacts({ vatPayer: true })
    const receipt = testIssuedDocumentRow(
      testReceiptWithoutBuyerContent(),
      testPhone
    )
    const taxDocument = testIssuedDocumentRow(
      testTaxDocumentReplacingReceiptContent(),
      testPhone,
      { replacedDocumentId: receipt.id }
    )
    const refundOfTheReceipt = testIssuedDocumentRow(
      testCorrectiveDocumentContent({
        kind: "refundReceipt",
        number: "K7QM-2027-000044",
        originalNumber: "K7QM-2027-000041",
      }),
      testPhone,
      {
        refundId: createIdFromString<"Refund">("refund") as RefundId,
        originalDocumentId: receipt.id,
      }
    )
    const offerButton = `${afterReceipt}.issue</button>`
    const showParty = (documents: ReadonlyArray<unknown>, account = vatPayer) =>
      show({ documents, facts: partyOf25000, account })

    it("offers a tax document for a buyer and says it is due within 15 days, and still offers it 30 days after the payment", () => {
      const offered = [
        `${afterReceipt}.offer`,
        "paymentDetail.taxDocument.dueWithin15Days",
        offerButton,
      ]

      state.now = new Date("2027-03-16T09:05:00.000Z")
      const nextDay = showParty([receipt])
      state.now = new Date("2027-04-14T09:05:00.000Z")
      const aMonthLater = showParty([receipt])

      for (const text of offered) {
        expect(nextDay).toContain(text)
        expect(aMonthLater).toContain(text)
      }
      expect(nextDay).not.toContain(`${afterReceipt}.issueOutsideApp`)
    })

    it("shows the receipt and the tax document that replaced it, says on the receipt which document replaced it, and nothing about two documents", () => {
      const card = showParty([receipt, taxDocument])

      for (const text of [
        "Doklad o zaplacení",
        "Daňový doklad",
        "Nahrazuje",
        "bez DPH 20 661,16 za kus",
        "paymentDetail.taxDocument.replacedBy K7QM-2027-000047",
      ]) {
        expect(card).toContain(text)
      }
      for (const text of [
        "paymentDetail.taxDocument.two",
        "paymentDetail.taxDocument.cancel",
        `${afterReceipt}.offer`,
        offerButton,
      ]) {
        expect(card).not.toContain(text)
      }
    })

    it("offers no tax document for a receipt a refund corrected, or one of an account that stopped being a VAT payer, and says it is issued outside the app", () => {
      for (const card of [
        showParty([receipt, refundOfTheReceipt]),
        showParty([receipt], testAccountDocumentFacts({ vatPayer: false })),
      ]) {
        expect(card).toContain(`${afterReceipt}.issueOutsideApp`)
        expect(card).not.toContain(offerButton)
        expect(card).not.toContain("paymentDetail.taxDocument.dueWithin15Days")
      }
    })

    it("says the tax document is corrected outside the app when a refund corrected the receipt it replaced", () => {
      const card = showParty([receipt, refundOfTheReceipt, taxDocument])

      expect(card).toContain(`${afterReceipt}.correctOutsideApp`)
      expect(card).not.toContain("paymentDetail.taxDocument.two")
    })
  })

  it("shows nothing for a payment settled before documents were on, without documents on, or on a demo account", () => {
    expect(
      show({
        facts: testPaymentDocumentFactsRow({
          claims: [testFactsRowClaim("card", { claimedAt: 500 })],
        }),
      })
    ).toBe("")
    expect(
      show({ account: testAccountDocumentFacts({ documentsIssuedFrom: null }) })
    ).toBe("")

    state.account = { device: { id: testTill }, demo: "demo" }
    expect(show({ documents: [payersDocument] })).toBe("")
  })
})

describe("PaymentDocumentMark", () => {
  it("marks a payment whose document waits, one with two documents and one its owner has not issued, and no other", () => {
    expect(
      renderToStaticMarkup(<PaymentDocumentMark mark="waits" />)
    ).toContain("paymentHistory.documentWaits")
    expect(renderToStaticMarkup(<PaymentDocumentMark mark="two" />)).toContain(
      "paymentHistory.twoDocuments"
    )
    expect(
      renderToStaticMarkup(<PaymentDocumentMark mark="notIssued" />)
    ).toContain("paymentHistory.documentNotIssued")
    expect(renderToStaticMarkup(<PaymentDocumentMark mark={undefined} />)).toBe(
      ""
    )
  })

  it("stops marking a payment once its surplus document is cancelled", async () => {
    await using context = await createEetTestContext()
    await using device = await createTestDeviceAccountDep()
    await using run = testCreateRun({
      ...context.deps,
      ...device.deviceAccount,
      deviceId: context.deviceId,
    })
    await issueDocuments(run, { vatPayer: false })
    const paymentId = await createTestPayment(context, { amount: 6_500 })
    await settleInCash(context, paymentId)
    await run.ok(issueTaxDocument(paymentId))
    const [tills] = await context.deps.evolu.loadQuery(
      taxDocumentsByPaymentIdQuery(paymentId)
    )
    if (tills === undefined) throw new Error("No document was issued.")
    // Evolu writes `createdAt` by itself.
    const { createdAt: _issuedAt, ...tillsColumns } = tills
    // The phone's own series, as if it issued the payment's document too.
    const phoneSeries = {
      codeIndex: NumberingCodeIndex(2),
      period: NumberingPeriod(String(tills.year)),
    }
    const duplicate = createTaxDocumentId({
      deviceId: testPhone,
      ...phoneSeries,
      serial: tills.serial,
    })
    await runMutationWithCompletion((options) => {
      context.deps.evolu.upsert(
        "taxDocument",
        { ...tillsColumns, ...phoneSeries, id: duplicate, deviceId: testPhone },
        { ...options, owner: context.deps.evoluOwner }
      )
    })
    const markInTheHistory = async () =>
      renderToStaticMarkup(
        <PaymentDocumentMark
          mark={documentMarksAt(
            await run.ok(loadDocumentsOverview(new Map())),
            new Date()
          ).get(paymentId)}
        />
      )

    expect(await markInTheHistory()).toContain("paymentHistory.twoDocuments")

    await run.orThrow(cancelSurplusDocument(duplicate))

    expect(await markInTheHistory()).toBe("")
  })
})
