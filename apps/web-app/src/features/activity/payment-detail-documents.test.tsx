import { sqliteTrue } from "@evolu/common"
import { paymentDocumentsQueries } from "@payky/app-shared/payment-documents"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { NonNegativeInteger } from "@payky/core/modules/shared/schema"
import {
  testAccountDocumentFacts,
  testDocumentContent,
  testFactsRowClaim,
  testIssuedDocumentRow,
  testNonPayerDocumentContent,
  testPaymentDocumentFactsRow,
  testPhone,
  testTill,
  testTransactionId,
} from "@payky/core/testing/tax-documents"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { PaymentDetailDocuments } from "./payment-detail-documents.tsx"
import { PaymentDocumentMark } from "./payment-document-mark.tsx"

const payment = testPaymentDocumentFactsRow()
const [
  documentsQuery,
  factsQuery,
  salesQuery,
  refundsQuery,
  legalEntityQuery,
  settingsQuery,
  taxRatesQuery,
  devicesQuery,
] = paymentDocumentsQueries(payment.id)

const state = vi.hoisted(() => ({
  rows: new Map<unknown, ReadonlyArray<unknown>>(),
  account: { device: { id: "" }, demo: null as string | null },
  seenDue: new Map<string, number>(),
  now: new Date(0),
}))

vi.mock("jotai", () => ({
  useAtomValue: () => state.account,
  useSetAtom: () => () => undefined,
}))
vi.mock("@/hooks/use-access.ts", () => ({
  useRequirePermission: () => ({ require: async () => true }),
}))
vi.mock("@/hooks/use-run-toast.ts", () => ({
  useRunToast: () => async () => true,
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
  refunds = [],
  account = testAccountDocumentFacts(),
}: {
  readonly documents?: ReadonlyArray<unknown>
  readonly facts?: typeof payment
  readonly sales?: ReadonlyArray<unknown>
  readonly refunds?: ReadonlyArray<unknown>
  readonly account?: ReturnType<typeof testAccountDocumentFacts>
} = {}): string => {
  state.rows = new Map<unknown, ReadonlyArray<unknown>>([
    [documentsQuery, documents],
    [factsQuery, [facts]],
    [salesQuery, sales],
    [refundsQuery, refunds],
    [legalEntityQuery, [account.legalEntity]],
    [settingsQuery, [account.settings]],
    [taxRatesQuery, account.taxRates],
    [devicesQuery, [{ id: testPhone, name: "Owner's phone" }]],
  ])
  return renderToStaticMarkup(
    <PaymentDetailDocuments paymentId={payment.id as PaymentId} />
  ).replace(/[  ]/gu, " ")
}

const payersDocument = testIssuedDocumentRow(testDocumentContent())
const goodsRefund = { amount: NonNegativeInteger(4_500), isTip: null }
const outsideApp = "paymentDetail.taxDocument.outsideApp"

describe("PaymentDetailDocuments", () => {
  beforeEach(() => {
    state.account = { device: { id: testTill }, demo: null }
    state.seenDue = new Map()
    state.now = new Date(0)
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
          pok: "pok-of-the-settlement",
        },
        {
          accountTransactionId: testTransactionId("transfer"),
          extraFrom: 0,
          pok: "pok-of-extra-money",
        },
      ],
    })

    expect(card).toContain("pok-of-the-settlement")
    expect(card).not.toContain("pok-of-extra-money")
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

  it("shows both documents of a payment and says the surplus one is corrected outside the app", () => {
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

  it("says a refund of goods needs a correction of a document that states VAT, and nothing after a non-payer's", () => {
    expect(
      show({ documents: [payersDocument], refunds: [goodsRefund] })
    ).toContain("paymentDetail.taxDocument.refundCorrection")
    expect(
      show({
        documents: [testIssuedDocumentRow(testNonPayerDocumentContent())],
        refunds: [goodsRefund],
      })
    ).not.toContain("paymentDetail.taxDocument.refundCorrection")
    expect(
      show({
        documents: [payersDocument],
        refunds: [{ ...goodsRefund, isTip: sqliteTrue }],
      })
    ).not.toContain("paymentDetail.taxDocument.refundCorrection")
  })

  it("names the identity value a document waits for", () => {
    const card = show({ account: testAccountDocumentFacts({ ico: null }) })

    expect(card).toContain(
      "paymentDetail.taxDocument.wait.identity settings.documents.ico"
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
      "paymentDetail.taxDocument.buyer.ico",
      "paymentDetail.taxDocument.buyer.name",
      "paymentDetail.taxDocument.buyer.seat",
      "paymentDetail.taxDocument.buyer.dic",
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
              seat: "Dlouhá 1, 110 00 Praha 1",
              dic: "CZ12345678",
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
})
