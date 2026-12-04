import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"

import {
  testAccountDocumentFacts,
  testDocumentContent,
  testFactsRowClaim,
  testIssuedDocumentRow,
  testNonPayerDocumentContent,
  testPaymentDocumentFactsRow,
  testPhone,
  testStandardRate,
  testTill,
  testTransactionId,
} from "../../testing/tax-documents.ts"
import { Dic } from "../legal-entity/legal-entity-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { GivenBuyer } from "./tax-document-types.ts"
import {
  countDocumentsStillWaiting,
  deriveIssueHereFromByPayment,
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
  derivePaymentDocumentsView,
  documentEetCode,
  documentMarksAt,
  issueHereFrom,
  offersIssueHere,
  registeredBuyer,
  TaxDocumentInputJson,
  toPaymentDocumentFacts,
} from "./tax-document-utils.ts"

const keypadSale = (
  row: Parameters<typeof testPaymentDocumentFactsRow>[0] = {},
  account: Parameters<typeof testAccountDocumentFacts>[0] = {}
) =>
  toPaymentDocumentFacts(
    testPaymentDocumentFactsRow(row),
    testAccountDocumentFacts(account)
  )

describe("derivePaymentDocumentState", () => {
  test("a settled payment's document is due from the device that recorded its settlement", () => {
    expect(derivePaymentDocumentState(keypadSale())).toMatchObject({
      type: "due",
      owner: testTill,
      draft: { kind: "receipt", goodsTotal: 12_000 },
    })
  })

  test("there is none while documents are off, before they were on, in another currency and without money", () => {
    expect(
      derivePaymentDocumentState(keypadSale({}, { documentsIssuedFrom: null }))
    ).toEqual({ type: "none" })
    expect(
      derivePaymentDocumentState(
        keypadSale({ claims: [testFactsRowClaim("card", { claimedAt: 500 })] })
      )
    ).toEqual({ type: "none" })
    expect(
      derivePaymentDocumentState({
        ...keypadSale(),
        settings: { fiatCurrency: "EUR" },
      })
    ).toEqual({ type: "none" })
    expect(derivePaymentDocumentState(keypadSale({ claims: [] }))).toEqual({
      type: "none",
    })
  })

  test("money below the goods since documents are on says the payment brought less", () => {
    expect(
      derivePaymentDocumentState(
        keypadSale({ claims: [testFactsRowClaim("card", { amount: 3_000 })] })
      )
    ).toEqual({ type: "broughtLess" })
  })

  test("a payment of a bill waits for named items while another document of the bill cannot be read", () => {
    const billId = "bill" as NonNullable<
      ReturnType<typeof testPaymentDocumentFactsRow>["billId"]
    >
    const rest = testPaymentDocumentFactsRow({
      billId,
      documentsOfBill: [
        {
          paymentId: createIdFromString<"Payment">("earlier") as PaymentId,
          contentJson: '{"kind":"future"}',
        },
      ],
    })

    expect(
      derivePaymentDocumentState(
        toPaymentDocumentFacts(rest, testAccountDocumentFacts())
      )
    ).toEqual({ type: "waits", wait: { reason: "items" } })
  })

  test("waits for the identity, for a rate and for the buyer", () => {
    expect(derivePaymentDocumentState(keypadSale({}, { ico: null }))).toEqual({
      type: "waits",
      wait: { reason: "identity", missing: ["ico"] },
    })
    expect(
      derivePaymentDocumentState(
        keypadSale({ keypadTaxRateId: null }, { vatPayer: true })
      )
    ).toEqual({
      type: "waits",
      wait: {
        reason: "lineWithoutRate",
        lines: [{ itemId: null, name: "Zboží a služby" }],
      },
    })
    expect(
      derivePaymentDocumentState(
        keypadSale(
          {
            amount: NonNegativeInteger(1_240_000),
            claims: [testFactsRowClaim("card", { amount: 1_240_000 })],
          },
          { vatPayer: true }
        )
      )
    ).toEqual({ type: "waits", wait: { reason: "buyer" } })
  })

  test("takes the rate staff gave for a line without one, and the device that gave it owns the document", () => {
    const given = keypadSale(
      {
        keypadTaxRateId: null,
        inputJson: z.encode(TaxDocumentInputJson, {
          deviceId: testPhone,
          givenAt: TimestampMs(2_500),
          lineRates: [{ itemId: null, taxRateId: testStandardRate }],
        }),
      },
      { vatPayer: true }
    )

    expect(derivePaymentDocumentState(given)).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: {
        lines: [{ name: "Zboží a služby", ratePercentage: 2100 }],
        recap: [{ base: 9_917, tax: 2_083, total: 12_000 }],
      },
    })
  })

  test("above 10 000 Kč takes the buyer staff saved, or the choice to issue without one, and the device that saved it owns the document", () => {
    const aboveTheLimit = (buyer: GivenBuyer) =>
      keypadSale(
        {
          amount: NonNegativeInteger(1_240_000),
          claims: [testFactsRowClaim("card", { amount: 1_240_000 })],
          inputJson: z.encode(TaxDocumentInputJson, {
            deviceId: testPhone,
            givenAt: TimestampMs(2_500),
            lineRates: [],
            buyer,
          }),
        },
        { vatPayer: true }
      )
    const firma = {
      name: "Firma a.s.",
      seat: "Dlouhá 1, 110 00 Praha 1",
      dic: "CZ12345678",
    }

    expect(derivePaymentDocumentState(aboveTheLimit(firma))).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: { kind: "fullTaxDocument", buyer: firma },
    })
    expect(derivePaymentDocumentState(aboveTheLimit("none"))).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: { kind: "receiptWithoutBuyer", recap: [] },
    })
  })

  test("the owner could issue a due document from its settlement, or from the moment staff last gave something for it when that came later", () => {
    const givenAt = (moment: number) =>
      keypadSale({
        inputJson: z.encode(TaxDocumentInputJson, {
          deviceId: testPhone,
          givenAt: TimestampMs(moment),
          lineRates: [],
        }),
      })

    expect(derivePaymentDocumentState(keypadSale())).toMatchObject({
      ownerCouldIssueAt: 2_000,
    })
    expect(derivePaymentDocumentState(givenAt(1_500))).toMatchObject({
      ownerCouldIssueAt: 2_000,
    })
    expect(derivePaymentDocumentState(givenAt(2_500))).toMatchObject({
      ownerCouldIssueAt: 2_500,
    })
  })
})

describe("registeredBuyer", () => {
  const registered = {
    legalName: NonEmptyString255("Firma a.s."),
    seatStreet: NonEmptyString255("Dlouhá 1"),
    seatTown: NonEmptyString255("Praha 1"),
    seatPostalCode: NonEmptyString255("110 00"),
    dic: Dic("CZ88403173"),
    registerEntry: null,
  }

  test("is the name, the sídlo on one row and the DIČ the register holds", () => {
    expect(registeredBuyer(registered)).toEqual({
      name: "Firma a.s.",
      seat: "Dlouhá 1, 110 00 Praha 1",
      dic: "CZ88403173",
    })
  })

  test("leaves out a sídlo the register holds only in part", () => {
    expect(
      registeredBuyer({ ...registered, seatStreet: null, dic: null })
    ).toEqual({ name: "Firma a.s.", seat: null, dic: null })
  })
})

describe("issueHereFrom", () => {
  test("is 10 minutes after the owner could issue, and at least a minute after this device saw the document due", () => {
    const ownerCouldIssueAt = TimestampMs(2_000)

    expect(issueHereFrom(ownerCouldIssueAt, TimestampMs(2_000))).toBe(602_000)
    expect(issueHereFrom(ownerCouldIssueAt, TimestampMs(3_600_000))).toBe(
      3_660_000
    )
  })

  test("is never while this device has not seen the document due", () => {
    expect(issueHereFrom(TimestampMs(2_000), undefined)).toBeNull()
  })
})

describe("offersIssueHere", () => {
  test("offers from the moment on, and never without one", () => {
    const from = TimestampMs(602_000)

    expect(offersIssueHere(from, new Date(601_999))).toBe(false)
    expect(offersIssueHere(from, new Date(602_000))).toBe(true)
    expect(offersIssueHere(null, new Date(9_999_999))).toBe(false)
  })
})

const view = (
  input: Partial<Parameters<typeof derivePaymentDocumentsView>[0]> = {}
) =>
  derivePaymentDocumentsView({
    documents: [],
    facts: keypadSale(),
    salesOfPayment: [],
    goodsRefunded: 0,
    seenDueAt: undefined,
    ...input,
  })

const payersDocument = testIssuedDocumentRow(testDocumentContent())
const nonPayersDocument = testIssuedDocumentRow(testNonPayerDocumentContent())

describe("derivePaymentDocumentsView", () => {
  test("shows a payment's document as it was issued, also while documents are off", () => {
    expect(
      view({
        documents: [payersDocument],
        facts: keypadSale({}, { documentsIssuedFrom: null }),
      })
    ).toMatchObject({
      type: "issued",
      documents: [
        {
          deviceId: testTill,
          content: { number: "K7QM-2027-000042" },
          eetCode: null,
        },
      ],
      moneyWithoutDocument: 0,
      refundNeedsCorrection: false,
    })
  })

  test("shows two documents of one payment, each with its number", () => {
    expect(
      view({
        documents: [
          payersDocument,
          testIssuedDocumentRow(
            testDocumentContent({ number: "3F8Z-2027-000007" }),
            testPhone
          ),
        ],
      })
    ).toMatchObject({
      type: "issued",
      documents: [
        { deviceId: testTill, content: { number: "K7QM-2027-000042" } },
        { deviceId: testPhone, content: { number: "3F8Z-2027-000007" } },
      ],
    })
  })

  test("counts no money as arriving after the document when a second document was issued for it", () => {
    expect(
      view({
        documents: [
          payersDocument,
          testIssuedDocumentRow(
            testDocumentContent({
              number: "3F8Z-2027-000007",
              settlement: {
                accountTransactionId: testTransactionId("transfer"),
                coveredTransactionIds: [testTransactionId("transfer")],
              },
            }),
            testPhone
          ),
        ],
        facts: keypadSale({
          claims: [
            testFactsRowClaim("card"),
            testFactsRowClaim("transfer", { claimedAt: 3_000 }),
          ],
        }),
      })
    ).toMatchObject({ type: "issued", moneyWithoutDocument: 0 })
  })

  test("keeps a document it cannot read as issued, and says how many it could not read", () => {
    const unreadable = { ...payersDocument, contentJson: '{"kind":"future"}' }

    expect(view({ documents: [unreadable] })).toMatchObject({
      type: "issued",
      documents: [],
      unreadableDocuments: 1,
    })
    expect(view({ documents: [payersDocument, unreadable] })).toMatchObject({
      documents: [{ content: { number: "K7QM-2027-000042" } }],
      unreadableDocuments: 1,
    })
  })

  test("says how much an earlier claim brought when it synced after the document", () => {
    expect(
      view({
        documents: [payersDocument],
        facts: keypadSale({
          claims: [
            testFactsRowClaim("synced-late", {
              amount: 3_000,
              claimedAt: 1_500,
            }),
            testFactsRowClaim("card"),
          ],
        }),
      })
    ).toMatchObject({ type: "issued", moneyWithoutDocument: 3_000 })
  })

  test("asks a VAT payer for a correction after goods were refunded from a document it cannot read", () => {
    const unreadable = { ...payersDocument, contentJson: '{"kind":"future"}' }

    expect(
      view({
        documents: [unreadable],
        facts: keypadSale({}, { vatPayer: true }),
        goodsRefunded: 4_500,
      })
    ).toMatchObject({ refundNeedsCorrection: true, moneyWithoutDocument: 0 })
    expect(
      view({ documents: [unreadable], goodsRefunded: 4_500 })
    ).toMatchObject({ refundNeedsCorrection: false })
  })

  test("says how much money arrived after the document", () => {
    expect(
      view({
        documents: [payersDocument],
        facts: keypadSale({
          claims: [
            testFactsRowClaim("card"),
            testFactsRowClaim("transfer", { claimedAt: 3_000 }),
          ],
        }),
      })
    ).toMatchObject({ type: "issued", moneyWithoutDocument: 12_000 })
  })

  test("asks for a correction after goods were refunded from a document that states VAT, and for none from a non-payer's", () => {
    expect(
      view({ documents: [payersDocument], goodsRefunded: 4_500 })
    ).toMatchObject({ refundNeedsCorrection: true })
    expect(view({ documents: [payersDocument] })).toMatchObject({
      refundNeedsCorrection: false,
    })
    expect(
      view({ documents: [nonPayersDocument], goodsRefunded: 4_500 })
    ).toMatchObject({ refundNeedsCorrection: false })
  })

  test("asks for a correction after goods were refunded from a full tax document, and for none from a receipt without a buyer", () => {
    const issuedAs = (kind: "fullTaxDocument" | "receiptWithoutBuyer") =>
      testIssuedDocumentRow(testDocumentContent({ kind }))

    expect(
      view({ documents: [issuedAs("fullTaxDocument")], goodsRefunded: 4_500 })
    ).toMatchObject({ refundNeedsCorrection: true })
    expect(
      view({
        documents: [issuedAs("receiptWithoutBuyer")],
        goodsRefunded: 4_500,
      })
    ).toMatchObject({ refundNeedsCorrection: false })
  })

  test("without a document says which device issues it, or that none does", () => {
    const matchedByTheApp = [testFactsRowClaim("transfer", { deviceId: null })]

    expect(view()).toEqual({
      type: "notIssuedYet",
      owner: testTill,
      issueHereFrom: null,
    })
    expect(
      view({
        facts: keypadSale({ deviceId: testPhone, claims: matchedByTheApp }),
      })
    ).toEqual({ type: "notIssuedYet", owner: testPhone, issueHereFrom: null })
    expect(
      view({ facts: keypadSale({ deviceId: null, claims: matchedByTheApp }) })
    ).toEqual({ type: "notIssuedYet", owner: null, issueHereFrom: null })
  })

  test("without a document says from when this device offers to issue it here, once it saw it due", () => {
    expect(view({ seenDueAt: TimestampMs(3_600_000) })).toEqual({
      type: "notIssuedYet",
      owner: testTill,
      issueHereFrom: 3_660_000,
    })
  })

  test("without a document says what it waits for, that the payment brought less, or nothing", () => {
    expect(view({ facts: keypadSale({}, { ico: null }) })).toEqual({
      type: "waits",
      wait: { reason: "identity", missing: ["ico"] },
    })
    expect(
      view({
        facts: keypadSale({
          claims: [testFactsRowClaim("card", { amount: 3_000 })],
        }),
      })
    ).toEqual({ type: "broughtLess" })
    expect(
      view({
        facts: keypadSale({
          claims: [testFactsRowClaim("card", { claimedAt: 500 })],
        }),
      })
    ).toEqual({ type: "none" })
  })
})

describe("documentEetCode", () => {
  const document = testDocumentContent()
  const sale = (
    settledBy: string | null,
    pok: string | null,
    extraFrom: number | null = null
  ) => ({
    accountTransactionId:
      settledBy === null ? null : testTransactionId(settledBy),
    extraFrom,
    pok,
  })

  test("is the code of the sale that reports the document's settlement, once EET confirmed it", () => {
    expect(documentEetCode(document, [sale("card", null)])).toBeNull()
    expect(documentEetCode(document, [sale("card", "pok-1")])).toBe("pok-1")
  })

  test("is never the code of an extra money sale or of another settlement's sale", () => {
    expect(
      documentEetCode(document, [
        sale("card", "pok-extra", 0),
        sale("earlier-claim", "pok-earlier"),
        sale(null, "pok-unnamed"),
      ])
    ).toBeNull()
  })
})

describe("countDocumentsStillWaiting", () => {
  test("counts the settled payments without a document, due or waiting, and no payment that brought less", () => {
    expect(
      countDocumentsStillWaiting({
        undocumented: [
          testPaymentDocumentFactsRow({ name: "due" }),
          testPaymentDocumentFactsRow({
            name: "without-rate",
            keypadTaxRateId: null,
          }),
          testPaymentDocumentFactsRow({
            name: "brought-less",
            claims: [testFactsRowClaim("part", { amount: 3_000 })],
          }),
        ],
        account: testAccountDocumentFacts({ vatPayer: true }),
      })
    ).toBe(2)
  })
})

describe("derivePaymentDocumentMarks", () => {
  test("marks a payment whose document waits and one with two documents, and no payment whose document is only due", () => {
    const withoutRate = testPaymentDocumentFactsRow({
      name: "without-rate",
      keypadTaxRateId: null,
    })
    const twice = createIdFromString<"Payment">("twice") as PaymentId

    expect(
      derivePaymentDocumentMarks({
        undocumented: [withoutRate],
        twiceDocumented: [{ paymentId: twice }],
        account: testAccountDocumentFacts({ vatPayer: true }),
      })
    ).toEqual(
      new Map([
        [withoutRate.id, "waits"],
        [twice, "two"],
      ])
    )
    expect(
      derivePaymentDocumentMarks({
        undocumented: [withoutRate],
        twiceDocumented: [],
        account: testAccountDocumentFacts(),
      })
    ).toEqual(new Map())
  })
})

describe("deriveIssueHereFromByPayment", () => {
  test("gives every due payment this device saw the moment it offers to issue it here, and no other payment", () => {
    const seen = testPaymentDocumentFactsRow({ name: "seen" })
    const unseen = testPaymentDocumentFactsRow({ name: "unseen" })
    const withoutRate = testPaymentDocumentFactsRow({
      name: "without-rate",
      keypadTaxRateId: null,
    })

    expect(
      deriveIssueHereFromByPayment({
        undocumented: [seen, unseen, withoutRate],
        account: testAccountDocumentFacts({ vatPayer: true }),
        seenDue: new Map([
          [seen.id, TimestampMs(2_000)],
          [withoutRate.id, TimestampMs(2_000)],
        ]),
      })
    ).toEqual(new Map([[seen.id, 602_000]]))
  })
})

describe("documentMarksAt", () => {
  test("marks a payment its owner has not issued once issue here is offered, beside the other marks", () => {
    const waiting = createIdFromString<"Payment">("waiting") as PaymentId
    const notIssued = createIdFromString<"Payment">("not-issued") as PaymentId
    const overview = {
      standingMarks: new Map([[waiting, "waits" as const]]),
      issueHereFromByPayment: new Map([[notIssued, TimestampMs(602_000)]]),
    }

    expect(documentMarksAt(overview, new Date(601_999))).toEqual(
      new Map([[waiting, "waits"]])
    )
    expect(documentMarksAt(overview, new Date(602_000))).toEqual(
      new Map([
        [waiting, "waits"],
        [notIssued, "notIssued"],
      ])
    )
  })
})
