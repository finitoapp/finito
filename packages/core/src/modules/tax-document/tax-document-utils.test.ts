import {
  createIdFromString,
  DateIso,
  sqliteFalse,
  sqliteTrue,
} from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  testAccountDocumentFacts,
  testCorrectiveDocumentContent,
  testDocumentContent,
  testDocumentId,
  testDocumentIssuedAt,
  testEetReport,
  testEetSale,
  testFactsRowClaim,
  testIssuedDocumentRow,
  testPaymentDocumentFactsRow,
  testPhone,
  testPolicyChanges,
  testReceiptWithoutBuyerContent,
  testStandardRate,
  testTaxDocumentReplacingReceiptContent,
  testTill,
  testTransactionId,
} from "../../testing/tax-documents.ts"
import type { ItemId } from "../item/item-types.ts"
import { VatNumber } from "../legal-entity/legal-entity-types.ts"
import type { MethodPolicy } from "../method-policy/method-policy-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import type { PaymentDocumentFactsRow } from "./tax-document-queries.ts"
import { documentText } from "./tax-document-text.ts"
import type {
  CorrectiveDocumentContent,
  GivenBuyer,
  NamedItem,
  TaxDocumentId,
  TaxDocumentInput,
} from "./tax-document-types.ts"
import {
  correctionEet,
  countDocumentsStillWaiting,
  deriveIssueHereFromByPayment,
  derivePaymentDocumentMarks,
  derivePaymentDocumentState,
  derivePaymentDocumentsView,
  documentEet,
  documentEetAt,
  documentEetSeenAt,
  documentMarksAt,
  documentSeriesRanges,
  documentTotal,
  draftTaxDocumentReplacing,
  EET_PRINT_WAIT_MS,
  issuedDocumentOf,
  issueHereFrom,
  itemsToName,
  offersIssueHere,
  paymentDocumentDecision,
  readDocumentContent,
  readSaleDocumentContent,
  registeredBuyer,
  reservesDocumentNumber,
  saleDocumentEet,
  soleStandingReceiptWithoutBuyer,
  standingDocumentRows,
  surplusCorrectionIds,
  TaxDocumentContentJson,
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
    ).toMatchObject({ type: "broughtLess", naming: { goods: 3_000 } })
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
    ).toEqual({ type: "waits", wait: { reason: "items", naming: null } })
  })

  test("waits for the identity, for a rate and for the buyer", () => {
    expect(
      derivePaymentDocumentState(keypadSale({}, { registrationNumber: null }))
    ).toEqual({
      type: "waits",
      wait: { reason: "identity", missing: ["registrationNumber"] },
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
      address: "Dlouhá 1, 110 00 Praha 1",
      vatNumber: "CZ12345678",
    }

    expect(derivePaymentDocumentState(aboveTheLimit(firma))).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: { kind: "fullTaxDocument", buyer: firma },
    })
    expect(derivePaymentDocumentState(aboveTheLimit("none"))).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: { kind: "receiptWithoutBuyer" },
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

const answered = (answer: Pick<TaxDocumentInput, "issue" | "eet">) =>
  z.encode(TaxDocumentInputJson, {
    deviceId: testPhone,
    givenAt: TimestampMs(2_500),
    lineRates: [],
    ...answer,
  })

describe("derivePaymentDocumentState: the group's policy", () => {
  test("a payment of an unset group is undecided and asks next time, and an explicit ask asks without it", () => {
    expect(
      derivePaymentDocumentState(keypadSale({}, { documentPolicies: [] }))
    ).toEqual({ type: "undecided", group: "card", asksNextTime: true })
    expect(
      derivePaymentDocumentState(
        keypadSale(
          {},
          {
            documentPolicies: testPolicyChanges([
              { group: "cash", policy: "always" },
            ]),
          }
        )
      )
    ).toEqual({ type: "undecided", group: "card", asksNextTime: true })
    expect(
      derivePaymentDocumentState(
        keypadSale(
          {},
          {
            documentPolicies: testPolicyChanges([
              { group: "card", policy: "ask" },
            ]),
          }
        )
      )
    ).toEqual({ type: "undecided", group: "card", asksNextTime: false })
  })

  test("never declines and staff's yes issues anyway, owned by the device that answered; staff's no declines under always", () => {
    const never = {
      documentPolicies: testPolicyChanges([{ group: "all", policy: "never" }]),
    }

    expect(derivePaymentDocumentState(keypadSale({}, never))).toEqual({
      type: "declined",
      group: "card",
    })
    expect(
      derivePaymentDocumentState(
        keypadSale({ inputJson: answered({ issue: "yes" }) }, never)
      )
    ).toMatchObject({ type: "due", owner: testPhone, ownerCouldIssueAt: 2_500 })
    expect(
      derivePaymentDocumentState(
        keypadSale({ inputJson: answered({ issue: "no" }) })
      )
    ).toEqual({ type: "declined", group: "card" })
    expect(
      derivePaymentDocumentState(
        keypadSale(
          { inputJson: answered({ issue: "yes" }) },
          { documentPolicies: [] }
        )
      )
    ).toMatchObject({ type: "due", owner: testPhone })
  })

  test("the policy in force at the settlement decides: one set after it takes no payment settled before it, and a later change does not reach back", () => {
    const alwaysFrom = (from: number) => ({
      documentPolicies: testPolicyChanges([
        { group: "card", policy: "always", from },
      ]),
    })

    expect(
      derivePaymentDocumentState(keypadSale({}, alwaysFrom(2_000)))
    ).toMatchObject({
      type: "due",
    })
    expect(
      derivePaymentDocumentState(keypadSale({}, alwaysFrom(2_001)))
    ).toEqual({
      type: "undecided",
      group: "card",
      asksNextTime: false,
    })
    for (const later of ["always", "ask", "never"] as const) {
      expect(
        derivePaymentDocumentState(
          keypadSale(
            {},
            {
              documentPolicies: testPolicyChanges([
                { group: "all", policy: "always" },
                { group: "all", policy: later, from: 3_000 },
              ]),
            }
          )
        )
      ).toMatchObject({ type: "due" })
    }
    expect(
      derivePaymentDocumentState(
        keypadSale({ inputJson: answered({ issue: "yes" }) }, alwaysFrom(2_001))
      )
    ).toMatchObject({ type: "due" })
  })

  test("the claim that settles the payment decides its group", () => {
    const cashThenCard = {
      claims: [
        testFactsRowClaim("cash", {
          amount: 4_000,
          claimedAt: 1_500,
          kind: "cashRegister",
        }),
        testFactsRowClaim("card", { amount: 8_000 }),
      ],
    }

    expect(
      derivePaymentDocumentState(
        keypadSale(cashThenCard, {
          documentPolicies: testPolicyChanges([
            { group: "cash", policy: "always" },
            { group: "card", policy: "never" },
          ]),
        })
      )
    ).toEqual({ type: "declined", group: "card" })
  })

  test("a sale EET reported keeps the payment's document, whatever its settling claim, its group's later policy or staff's no says, but not with documents off", () => {
    // 40 came by card while card was always, and EET reported it; the rest
    // came in cash once both groups were never.
    const reportedThenSettledInCash = {
      eetReported: sqliteTrue,
      claims: [
        testFactsRowClaim("card", { amount: 4_000, claimedAt: 1_500 }),
        testFactsRowClaim("cash", { amount: 8_000, kind: "cashRegister" }),
      ],
    } as const
    const neverLater = {
      documentPolicies: testPolicyChanges([
        { group: "all", policy: "always" },
        { group: "all", policy: "never", from: 1_800 },
      ]),
    }

    expect(
      derivePaymentDocumentState(
        keypadSale(
          { ...reportedThenSettledInCash, eetReported: sqliteFalse },
          neverLater
        )
      )
    ).toEqual({ type: "declined", group: "cash" })
    expect(
      derivePaymentDocumentState(
        keypadSale(reportedThenSettledInCash, neverLater)
      )
    ).toMatchObject({ type: "due", draft: { goodsTotal: 12_000 } })
    expect(
      paymentDocumentDecision(keypadSale(reportedThenSettledInCash, neverLater))
    ).toMatchObject({ decision: "issue", group: "cash" })
    expect(
      derivePaymentDocumentState(
        keypadSale({
          eetReported: sqliteTrue,
          inputJson: answered({ issue: "no" }),
        })
      )
    ).toMatchObject({ type: "due" })
    expect(
      derivePaymentDocumentState(
        keypadSale(reportedThenSettledInCash, {
          ...neverLater,
          documentsIssuedFrom: null,
        })
      )
    ).toEqual({ type: "none" })
  })

  test("a card corrected to cash keeps the card's policy: no document is dropped or added, and one still to come says cash (payment/0044)", () => {
    const corrected = {
      claims: [
        testFactsRowClaim("card", {
          kind: "cashRegister",
          correctedToCashAt: TimestampMs(3_000),
        }),
      ],
      cashReceivedAmount: NonNegativeInteger(12_000),
    }
    const policies = (card: MethodPolicy, cash: MethodPolicy) => ({
      documentPolicies: testPolicyChanges([
        { group: "card", policy: card },
        { group: "cash", policy: cash },
      ]),
    })

    expect(
      derivePaymentDocumentState(
        keypadSale(corrected, policies("always", "never"))
      )
    ).toMatchObject({ type: "due", draft: { paymentMethod: "cash" } })
    expect(
      derivePaymentDocumentState(
        keypadSale(corrected, policies("never", "always"))
      )
    ).toEqual({ type: "declined", group: "card" })
    expect(
      derivePaymentDocumentState(
        keypadSale(corrected, policies("ask", "always"))
      )
    ).toEqual({ type: "undecided", group: "card", asksNextTime: false })
  })

  test("a bank transfer corrected to cash keeps the transfer's policy, not the card's (payment/0046)", () => {
    expect(
      derivePaymentDocumentState(
        keypadSale(
          {
            claims: [
              testFactsRowClaim("transfer", {
                kind: "cashRegister",
                correctedToCashAt: TimestampMs(3_000),
                correctedToCashFromKind: "iban",
              }),
            ],
            cashReceivedAmount: NonNegativeInteger(12_000),
          },
          {
            documentPolicies: testPolicyChanges([
              { group: "transfer", policy: "never" },
              { group: "card", policy: "always" },
              { group: "cash", policy: "always" },
            ]),
          }
        )
      )
    ).toEqual({ type: "declined", group: "transfer" })
  })
})

const pizzaBill = "pizza-bill" as NonNullable<PaymentDocumentFactsRow["billId"]>

const frozenLine = (
  name: string,
  quantity: number,
  totalAmount: number,
  type: PaymentDocumentFactsRow["frozenLines"][number]["type"] = "catalogItem"
): PaymentDocumentFactsRow["frozenLines"][number] =>
  ({
    itemId: createIdFromString<"Item">(name) as ItemId,
    catalogItemId: null,
    type,
    quantity,
    totalAmount,
    discountShare: null,
    name,
    unitAmount: totalAmount / quantity,
    taxRateId: testStandardRate,
  }) as PaymentDocumentFactsRow["frozenLines"][number]

const pizzasBeersAndTiramisus = [
  frozenLine("Pizza", 2, 50_000),
  frozenLine("Pivo", 5, 30_000),
  frozenLine("Tiramisu", 2, 40_000),
]

const onePizzaAndFiftyOfTheTiramisu: ReadonlyArray<NamedItem> = [
  {
    by: "pieces",
    itemId: createIdFromString<"Item">("Pizza"),
    quantity: 1,
    amount: 25_000,
    discount: 0,
  },
  {
    by: "amount",
    itemId: createIdFromString<"Item">("Tiramisu"),
    amount: 5_000,
  },
]

const namedOnThePhone = (namedItems: ReadonlyArray<NamedItem>) =>
  z.encode(TaxDocumentInputJson, {
    deviceId: testPhone,
    givenAt: TimestampMs(2_500),
    lineRates: [],
    namedItems: [...namedItems],
  })

const transferOf = (amount: number, claimedAt = 2_000) =>
  testFactsRowClaim(`transfer-${amount}-${claimedAt}`, {
    amount,
    claimedAt,
    kind: "iban",
  })

const thirtyCrownsOfTwelveHundred = testPaymentDocumentFactsRow({
  name: "short",
  billId: pizzaBill,
  amount: NonNegativeInteger(120_000),
  claims: [transferOf(30_000)],
  frozenLines: pizzasBeersAndTiramisus,
})

const ofThePizzaBill = (row: PaymentDocumentFactsRow) =>
  toPaymentDocumentFacts(row, testAccountDocumentFacts({ vatPayer: true }))

describe("derivePaymentDocumentState: named items", () => {
  test("waits for named items when the lines do not add up to the payment's goods", () => {
    const eightHundredOfTwelveHundred = testPaymentDocumentFactsRow({
      billId: pizzaBill,
      amount: NonNegativeInteger(80_000),
      claims: [testFactsRowClaim("card", { amount: 80_000 })],
      frozenLines: pizzasBeersAndTiramisus,
    })

    expect(
      derivePaymentDocumentState(ofThePizzaBill(eightHundredOfTwelveHundred))
    ).toMatchObject({
      type: "waits",
      wait: {
        reason: "items",
        naming: {
          goods: 80_000,
          left: [
            { name: "Pizza", quantity: 2, amount: 50_000 },
            { name: "Pivo", quantity: 5, amount: 30_000 },
            { name: "Tiramisu", quantity: 2, amount: 40_000 },
          ],
        },
      },
    })
  })

  test("short money waits for what it paid to be named, and the 300 Kč named as 1× Pizza and 50 Kč of the Tiramisu is documented for 300,00 by the device that named it", () => {
    expect(
      derivePaymentDocumentState(ofThePizzaBill(thirtyCrownsOfTwelveHundred))
    ).toMatchObject({ type: "broughtLess", naming: { goods: 30_000 } })

    const named = derivePaymentDocumentState(
      ofThePizzaBill({
        ...thirtyCrownsOfTwelveHundred,
        inputJson: namedOnThePhone(onePizzaAndFiftyOfTheTiramisu),
      })
    )

    expect(named).toMatchObject({
      type: "due",
      owner: testPhone,
      draft: {
        kind: "simplifiedTaxDocument",
        lines: [
          { name: "Pizza", quantity: 1, amount: 25_000 },
          { name: "Tiramisu", amount: 5_000, partOf: 40_000 },
        ],
        recap: [{ base: 24_793, tax: 5_207, total: 30_000 }],
        goodsTotal: 30_000,
        overpayment: 0,
        paid: 30_000,
        paymentMethod: "transfer",
      },
    })
  })

  test("the rest of 900 Kč after the 300 Kč named as 1× Pizza and 50 Kč of the Tiramisu lists 1× Pizza, 5× Pivo and 350 Kč of the Tiramisu, issued by its own owner", () => {
    const rest = testPaymentDocumentFactsRow({
      name: "rest",
      billId: pizzaBill,
      amount: NonNegativeInteger(90_000),
      claims: [testFactsRowClaim("card", { amount: 90_000, claimedAt: 3_000 })],
      frozenLines: pizzasBeersAndTiramisus,
      inputsOfBill: [
        {
          paymentId: thirtyCrownsOfTwelveHundred.id,
          contentJson: namedOnThePhone(onePizzaAndFiftyOfTheTiramisu),
        },
      ],
    })

    expect(derivePaymentDocumentState(ofThePizzaBill(rest))).toMatchObject({
      type: "due",
      owner: testTill,
      draft: {
        lines: [
          { name: "Pizza", quantity: 1, amount: 25_000 },
          { name: "Pivo", quantity: 5, amount: 30_000 },
          { name: "Tiramisu", amount: 35_000, partOf: 40_000 },
        ],
        goodsTotal: 90_000,
      },
    })
    expect(
      itemsToName(
        derivePaymentDocumentState(
          ofThePizzaBill({
            ...rest,
            claims: [transferOf(50_000, 3_000)],
          })
        )
      )?.left
    ).toMatchObject([
      { name: "Pizza", quantity: 1 },
      { name: "Pivo", quantity: 5 },
      { name: "Tiramisu", amount: 35_000, partOf: 40_000 },
    ])
  })

  test("the rest waits while the items of another payment of its bill cannot be read, and another payment's input that names no items takes nothing", () => {
    const restBeside = (contentJson: string) =>
      ofThePizzaBill(
        testPaymentDocumentFactsRow({
          billId: pizzaBill,
          amount: NonNegativeInteger(90_000),
          claims: [testFactsRowClaim("card", { amount: 90_000 })],
          frozenLines: pizzasBeersAndTiramisus,
          inputsOfBill: [
            { paymentId: thirtyCrownsOfTwelveHundred.id, contentJson },
          ],
        })
      )

    expect(
      derivePaymentDocumentState(
        restBeside(
          JSON.stringify({
            deviceId: testPhone,
            lineRates: [],
            namedItems: [{ by: "weight", itemId: "Pizza", grams: 300 }],
          })
        )
      )
    ).toEqual({ type: "waits", wait: { reason: "items", naming: null } })
    expect(
      derivePaymentDocumentState(
        restBeside(
          z.encode(TaxDocumentInputJson, {
            deviceId: testPhone,
            lineRates: [],
            buyer: "none",
          })
        )
      )
    ).toMatchObject({
      type: "waits",
      wait: { reason: "items", naming: { goods: 90_000 } },
    })
    expect(
      itemsToName(
        derivePaymentDocumentState(
          restBeside(
            z.encode(TaxDocumentInputJson, {
              deviceId: testPhone,
              lineRates: [],
            })
          )
        )
      )?.left
    ).toHaveLength(3)
  })

  test("a payment of a bill whose every line another payment paid has nothing to name, and waits", () => {
    const wholeBill: ReadonlyArray<NamedItem> = pizzasBeersAndTiramisus.map(
      (line) => ({
        by: "pieces",
        itemId: line.itemId,
        quantity: line.quantity,
        amount: line.totalAmount,
        discount: 0,
      })
    )
    const second = testPaymentDocumentFactsRow({
      billId: pizzaBill,
      amount: NonNegativeInteger(30_000),
      claims: [testFactsRowClaim("card", { amount: 30_000 })],
      frozenLines: pizzasBeersAndTiramisus,
      inputsOfBill: [
        {
          paymentId: thirtyCrownsOfTwelveHundred.id,
          contentJson: namedOnThePhone(wholeBill),
        },
      ],
    })

    expect(derivePaymentDocumentState(ofThePizzaBill(second))).toEqual({
      type: "waits",
      wait: { reason: "items", naming: null },
    })
  })

  test("named items that another payment's named items took since wait for the items to be named again", () => {
    const short = ofThePizzaBill({
      ...thirtyCrownsOfTwelveHundred,
      inputJson: namedOnThePhone(onePizzaAndFiftyOfTheTiramisu),
      inputsOfBill: [
        {
          paymentId: createIdFromString<"Payment">("other") as PaymentId,
          contentJson: namedOnThePhone([
            {
              by: "pieces",
              itemId: createIdFromString<"Item">("Pizza"),
              quantity: 2,
              amount: 50_000,
              discount: 0,
            },
          ]),
        },
      ],
    })

    expect(derivePaymentDocumentState(short)).toMatchObject({
      type: "broughtLess",
      naming: { goods: 30_000 },
    })
  })

  test("short money that brought no more than its tip gets no document and offers nothing, and money above its tip is named", () => {
    const withATip = (brought: number) =>
      derivePaymentDocumentState(
        ofThePizzaBill({
          ...thirtyCrownsOfTwelveHundred,
          tipAmount: NonNegativeInteger(5_000),
          claims: [transferOf(brought)],
        })
      )

    expect(withATip(5_000)).toEqual({ type: "broughtNoGoods" })
    expect(withATip(5_001)).toMatchObject({
      type: "broughtLess",
      naming: { goods: 1 },
    })
  })

  test("short money whose goods lines left cannot reach what it brought cannot be named here, and can once they reach it", () => {
    const pizzaAndATip = [
      frozenLine("Pizza", 1, 25_000),
      frozenLine("Spropitné", 1, 10_000, "tip"),
    ]
    const transferFor = (brought: number) =>
      derivePaymentDocumentState(
        ofThePizzaBill(
          testPaymentDocumentFactsRow({
            billId: pizzaBill,
            amount: NonNegativeInteger(35_000),
            claims: [transferOf(brought)],
            frozenLines: pizzaAndATip,
          })
        )
      )

    expect(transferFor(30_000)).toEqual({ type: "broughtLess", naming: null })
    expect(transferFor(20_000)).toMatchObject({
      type: "broughtLess",
      naming: { goods: 20_000, left: [{ name: "Pizza", amount: 25_000 }] },
    })
  })

  test("a tip line is never named and stays with the rest of the bill", () => {
    const pizzaAndATip = [
      frozenLine("Pizza", 1, 25_000),
      frozenLine("Spropitné", 1, 10_000, "tip"),
    ]
    const twoHundredOfThePizza: ReadonlyArray<NamedItem> = [
      {
        by: "amount",
        itemId: createIdFromString<"Item">("Pizza"),
        amount: 20_000,
      },
    ]
    const short = testPaymentDocumentFactsRow({
      name: "short",
      billId: pizzaBill,
      amount: NonNegativeInteger(35_000),
      claims: [transferOf(20_000)],
      frozenLines: pizzaAndATip,
      inputJson: namedOnThePhone(twoHundredOfThePizza),
    })
    const rest = testPaymentDocumentFactsRow({
      name: "rest",
      billId: pizzaBill,
      amount: NonNegativeInteger(15_000),
      claims: [testFactsRowClaim("card", { amount: 15_000, claimedAt: 3_000 })],
      frozenLines: pizzaAndATip,
      inputsOfBill: [
        {
          paymentId: short.id,
          contentJson: namedOnThePhone(twoHundredOfThePizza),
        },
      ],
    })

    expect(derivePaymentDocumentState(ofThePizzaBill(short))).toMatchObject({
      type: "due",
      draft: {
        lines: [{ name: "Pizza", amount: 20_000, partOf: 25_000 }],
        tipLines: [],
        goodsTotal: 20_000,
      },
    })
    expect(derivePaymentDocumentState(ofThePizzaBill(rest))).toMatchObject({
      type: "due",
      draft: {
        lines: [{ name: "Pizza", amount: 5_000, partOf: 25_000 }],
        tipLines: [{ amount: 10_000 }],
        goodsTotal: 5_000,
      },
    })
  })

  test("a payment first claimed before the documents moment gets none and offers no naming, also when more is claimed after it", () => {
    const claimedBefore = ofThePizzaBill({
      ...thirtyCrownsOfTwelveHundred,
      claims: [transferOf(30_000, 500), transferOf(90_000, 3_000)],
    })

    expect(derivePaymentDocumentState(claimedBefore)).toEqual({ type: "none" })
    expect(
      derivePaymentDocumentState(
        ofThePizzaBill({
          ...thirtyCrownsOfTwelveHundred,
          claims: [transferOf(30_000, 500)],
        })
      )
    ).toEqual({ type: "none" })
  })
})

describe("itemsToName", () => {
  test("offers the items of a part payment and of short money, and nothing for any other state", () => {
    const naming = {
      goods: 30_000,
      whole: [],
      left: [],
    }

    expect(
      itemsToName({ type: "waits", wait: { reason: "items", naming } })
    ).toBe(naming)
    expect(itemsToName({ type: "broughtLess", naming })).toBe(naming)
    expect(
      itemsToName({ type: "waits", wait: { reason: "items", naming: null } })
    ).toBeNull()
    expect(itemsToName({ type: "waits", wait: { reason: "buyer" } })).toBeNull()
    expect(itemsToName({ type: "none" })).toBeNull()
  })
})

describe("reservesDocumentNumber", () => {
  test("reserves the number of a decided document that counts as paid, with goods, whether it is due or still waits, and of no other", () => {
    const naming = { goods: 30_000, whole: [], left: [] }

    expect(
      [
        { type: "due", owner: null, ownerCouldIssueAt: 0, draft: {} },
        { type: "waits", wait: { reason: "buyer" } },
        { type: "waits", wait: { reason: "items", naming } },
        { type: "broughtLess", naming },
      ].map((state) => reservesDocumentNumber(state as never))
    ).toEqual([true, true, true, true])
    expect(
      [
        { type: "none" },
        { type: "undecided", group: "cash", asksNextTime: false },
        { type: "declined", group: "cash" },
        { type: "broughtNoGoods" },
      ].map((state) => reservesDocumentNumber(state as never))
    ).toEqual([false, false, false, false])
  })
})

describe("registeredBuyer", () => {
  const registered = {
    legalName: NonEmptyString255("Firma a.s."),
    addressLine: NonEmptyString255("Dlouhá 1"),
    city: NonEmptyString255("Praha 1"),
    postalCode: NonEmptyString255("110 00"),
    vatNumber: VatNumber("CZ88403173"),
    registerEntry: null,
  }

  test("is the name, the sídlo on one row and the DIČ the register holds", () => {
    expect(registeredBuyer(registered)).toEqual({
      name: "Firma a.s.",
      address: "Dlouhá 1, 110 00 Praha 1",
      vatNumber: "CZ88403173",
    })
  })

  test("leaves out a sídlo the register holds only in part", () => {
    expect(
      registeredBuyer({ ...registered, addressLine: null, vatNumber: null })
    ).toEqual({ name: "Firma a.s.", address: null, vatNumber: null })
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
    reversalsOfPayment: [],
    eetDue: false,
    showsEetCode: true,
    seenDueAt: undefined,
    ...input,
  })

const payersDocument = testIssuedDocumentRow(testDocumentContent())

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
          eet: { type: "none" },
        },
      ],
      moneyWithoutDocument: 0,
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

  test("leaves the document of short money as it was, and says the 900 Kč claimed after it has none", () => {
    const shortMoneysDocument = testIssuedDocumentRow(
      testDocumentContent({
        settlement: {
          accountTransactionId: transferOf(30_000).accountTransactionId,
          coveredTransactionIds: [transferOf(30_000).accountTransactionId],
        },
      })
    )

    expect(
      view({
        documents: [shortMoneysDocument],
        facts: ofThePizzaBill({
          ...thirtyCrownsOfTwelveHundred,
          claims: [transferOf(30_000), transferOf(90_000, 4_000)],
          inputJson: namedOnThePhone(onePizzaAndFiftyOfTheTiramisu),
        }),
      })
    ).toMatchObject({
      type: "issued",
      documents: [{ content: { number: "K7QM-2027-000042" } }],
      moneyWithoutDocument: 90_000,
      owed: { type: "none" },
    })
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

  test("lists corrections by issue time across a monthly serial reset", () => {
    const correction = (number: string, issuedOn: string) =>
      testIssuedDocumentRow(
        testCorrectiveDocumentContent({ number, issuedOn }),
        testPhone,
        {
          refundId: createIdFromString<"Refund">(number) as RefundId,
          originalDocumentId: payersDocument.id,
        }
      )
    const june = correction("202706-A-000040", "2027-06-30")
    const july = correction("202707-A-000001", "2027-07-01")
    expect(view({ documents: [payersDocument, july, june] })).toMatchObject({
      documents: [{ corrections: [{ id: june.id }, { id: july.id }] }],
    })
  })

  test("lists each corrective document under the document it corrects, with its refund's reversal code and never the sale's", () => {
    const croissantRefund = createIdFromString<"Refund">(
      "croissant-refund"
    ) as RefundId
    const correction = testIssuedDocumentRow(
      testCorrectiveDocumentContent(),
      testPhone,
      {
        refundId: croissantRefund,
        originalDocumentId: testDocumentId("K7QM-2027-000042"),
      }
    )
    const sales = [
      {
        ...testEetSale({ pok: "pok-of-the-sale" }),
        accountTransactionId: testTransactionId("card"),
        extraFrom: null,
      },
    ]

    expect(
      view({ documents: [payersDocument, correction], salesOfPayment: sales })
    ).toMatchObject({
      type: "issued",
      documents: [
        {
          content: { number: "K7QM-2027-000042" },
          eet: { type: "confirmed", pok: "pok-of-the-sale" },
          corrections: [
            {
              deviceId: testPhone,
              content: {
                kind: "correctiveTaxDocument",
                number: "K7QM-2027-000045",
              },
              eet: { type: "sending" },
            },
          ],
        },
      ],
      standingDocuments: 1,
      unreadableDocuments: 0,
    })
    expect(
      view({
        documents: [payersDocument, correction],
        salesOfPayment: sales,
        reversalsOfPayment: [
          {
            ...testEetReport({ pok: "pok-of-the-reversal" }),
            refundId: croissantRefund,
          },
        ],
      })
    ).toMatchObject({
      documents: [
        {
          corrections: [
            { eet: { type: "confirmed", pok: "pok-of-the-reversal" } },
          ],
        },
      ],
    })
  })

  test("shows no EET row and waits for no POK, a sale's or a reversal's, while documents do not show it", () => {
    const croissantRefund = createIdFromString<"Refund">(
      "croissant-refund"
    ) as RefundId
    const correction = testIssuedDocumentRow(
      testCorrectiveDocumentContent(),
      testPhone,
      {
        refundId: croissantRefund,
        originalDocumentId: testDocumentId("K7QM-2027-000042"),
      }
    )
    const sales = [
      {
        ...testEetSale({ pok: "pok-of-the-sale" }),
        accountTransactionId: testTransactionId("card"),
        extraFrom: null,
      },
    ]

    expect(
      view({
        documents: [payersDocument, correction],
        salesOfPayment: sales,
        showsEetCode: false,
      })
    ).toMatchObject({
      documents: [
        { eet: { type: "none" }, corrections: [{ eet: { type: "none" } }] },
      ],
    })
    expect(
      view({ documents: [payersDocument], eetDue: true, showsEetCode: false })
    ).toMatchObject({ documents: [{ eet: { type: "none" } }] })
  })

  test("keeps a duplicate cancelled by a corrective document listed, and counts only the standing documents", () => {
    const duplicate = testIssuedDocumentRow(
      testDocumentContent({ number: "B2XR-2027-000007" }),
      testPhone
    )
    const cancel = testIssuedDocumentRow(
      testCorrectiveDocumentContent({
        number: "B2XR-2027-000008",
        originalNumber: "B2XR-2027-000007",
        reason: "duplicate",
        refundMethod: null,
      }),
      testPhone,
      { originalDocumentId: duplicate.id }
    )

    expect(view({ documents: [payersDocument, duplicate] })).toMatchObject({
      standingDocuments: 2,
    })
    expect(
      view({ documents: [payersDocument, duplicate, cancel] })
    ).toMatchObject({
      type: "issued",
      documents: [
        {
          content: { number: "K7QM-2027-000042" },
          isCancellable: false,
          isStanding: true,
        },
        {
          content: { number: "B2XR-2027-000007" },
          isCancellable: false,
          isStanding: false,
          corrections: [
            {
              content: { number: "B2XR-2027-000008", reason: "duplicate" },
              eet: { type: "none" },
            },
          ],
        },
      ],
      standingDocuments: 1,
    })
  })

  test("offers to cancel each standing document of a payment that has two, never one a refund corrected, and none once one is cancelled", () => {
    const duplicate = testIssuedDocumentRow(
      testDocumentContent({ number: "B2XR-2027-000007" }),
      testPhone
    )
    const refundsCorrection = testIssuedDocumentRow(
      testCorrectiveDocumentContent(),
      testTill,
      {
        refundId: createIdFromString<"Refund">("refund") as RefundId,
        originalDocumentId: payersDocument.id,
      }
    )
    const cancel = testIssuedDocumentRow(
      testCorrectiveDocumentContent({
        number: "B2XR-2027-000008",
        reason: "duplicate",
        refundMethod: null,
      }),
      testPhone,
      { originalDocumentId: duplicate.id }
    )
    const cancellable = (
      documents: ReadonlyArray<ReturnType<typeof testIssuedDocumentRow>>
    ) => {
      const shown = view({ documents })
      return shown.type === "issued"
        ? shown.documents.map((document) => document.isCancellable)
        : []
    }

    expect(cancellable([payersDocument])).toEqual([false])
    expect(cancellable([payersDocument, duplicate])).toEqual([true, true])
    expect(cancellable([payersDocument, duplicate, refundsCorrection])).toEqual(
      [false, true]
    )
    expect(cancellable([payersDocument, duplicate, cancel])).toEqual([
      false,
      false,
    ])
  })

  test("offers to cancel only the later of two documents issued under one number, and the earlier once a refund corrected the later", () => {
    const copy = {
      ...testIssuedDocumentRow(testDocumentContent(), testPhone, {
        createdAt: DateIso.orThrow("2027-03-15T08:06:00.000Z"),
      }),
      id: testDocumentId("copy-of-K7QM-2027-000042"),
    }
    const copysCorrection = testIssuedDocumentRow(
      testCorrectiveDocumentContent(),
      testTill,
      {
        refundId: createIdFromString<"Refund">("refund") as RefundId,
        originalDocumentId: copy.id,
      }
    )
    const cancellable = (
      documents: ReadonlyArray<ReturnType<typeof testIssuedDocumentRow>>
    ) => {
      const shown = view({ documents })
      return shown.type === "issued"
        ? shown.documents.map((document) => document.isCancellable)
        : []
    }

    expect(cancellable([copy, payersDocument])).toEqual([true, false])
    expect(cancellable([payersDocument, copy, copysCorrection])).toEqual([
      true,
      false,
    ])
  })

  test("names a standing document whose sale EET has under another number, and no cancelled one", () => {
    const sale = {
      ...testEetSale({ pok: "pok-of-the-sale" }),
      accountTransactionId: testTransactionId("card"),
      sequenceNumber: "K7QM-2027-000041",
    }
    const cancel = testIssuedDocumentRow(
      testCorrectiveDocumentContent({
        number: "K7QM-2027-000043",
        reason: "duplicate",
        refundMethod: null,
      }),
      testTill,
      { originalDocumentId: payersDocument.id }
    )

    expect(
      view({ documents: [payersDocument], salesOfPayment: [sale] })
    ).toMatchObject({
      eetNumberMismatches: [
        { number: "K7QM-2027-000042", saleNumber: "K7QM-2027-000041" },
      ],
      documents: [{ eet: { type: "none" } }],
    })
    expect(
      view({ documents: [payersDocument, cancel], salesOfPayment: [sale] })
    ).toMatchObject({ eetNumberMismatches: [] })
  })

  test("once no document stands, says what the payment is owed as for a payment without one", () => {
    const duplicate = testIssuedDocumentRow(
      testDocumentContent({ number: "B2XR-2027-000007" }),
      testPhone
    )
    const cancelOf = (number: string, originalDocumentId: TaxDocumentId) =>
      testIssuedDocumentRow(
        testCorrectiveDocumentContent({
          number,
          reason: "duplicate",
          refundMethod: null,
        }),
        testPhone,
        { originalDocumentId }
      )

    expect(
      view({
        documents: [
          payersDocument,
          duplicate,
          cancelOf("B2XR-2027-000008", payersDocument.id),
          cancelOf("B2XR-2027-000009", duplicate.id),
        ],
        seenDueAt: TimestampMs(3_600_000),
      })
    ).toMatchObject({
      type: "issued",
      standingDocuments: 0,
      owed: { type: "notIssuedYet", owner: testTill, issueHereFrom: 3_660_000 },
    })
    expect(view({ documents: [payersDocument] })).toMatchObject({
      owed: { type: "none" },
    })
  })

  test("counts the money a cancelled duplicate covered as arriving without a document", () => {
    const secondSettlement = testIssuedDocumentRow(
      testDocumentContent({
        number: "B2XR-2027-000007",
        settlement: {
          accountTransactionId: testTransactionId("transfer"),
          coveredTransactionIds: [testTransactionId("transfer")],
        },
      }),
      testPhone
    )
    const paidTwice = keypadSale({
      claims: [
        testFactsRowClaim("card"),
        testFactsRowClaim("transfer", { claimedAt: 3_000 }),
      ],
    })

    expect(
      view({ documents: [payersDocument, secondSettlement], facts: paidTwice })
    ).toMatchObject({ moneyWithoutDocument: 0 })
    expect(
      view({
        documents: [
          payersDocument,
          secondSettlement,
          testIssuedDocumentRow(
            testCorrectiveDocumentContent({
              number: "B2XR-2027-000008",
              reason: "duplicate",
              refundMethod: null,
            }),
            testPhone,
            { originalDocumentId: secondSettlement.id }
          ),
        ],
        facts: paidTwice,
      })
    ).toMatchObject({ moneyWithoutDocument: 12_000 })
  })

  test("says it cannot read a corrective document from a newer app, and still shows the document it corrects", () => {
    const unreadableCorrection = {
      ...testIssuedDocumentRow(testCorrectiveDocumentContent(), testPhone, {
        refundId: createIdFromString<"Refund">("refund") as RefundId,
        originalDocumentId: payersDocument.id,
      }),
      contentJson: '{"kind":"future"}',
    }

    expect(
      view({ documents: [payersDocument, unreadableCorrection] })
    ).toMatchObject({
      documents: [{ content: { number: "K7QM-2027-000042" }, corrections: [] }],
      standingDocuments: 1,
      unreadableDocuments: 1,
    })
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
    expect(
      view({ facts: keypadSale({}, { registrationNumber: null }) })
    ).toEqual({
      type: "waits",
      wait: { reason: "identity", missing: ["registrationNumber"] },
    })
    expect(
      view({
        facts: keypadSale({
          claims: [testFactsRowClaim("card", { amount: 3_000 })],
        }),
      })
    ).toMatchObject({ type: "broughtLess", naming: { goods: 3_000 } })
    expect(
      view({
        facts: keypadSale({
          claims: [testFactsRowClaim("card", { claimedAt: 500 })],
        }),
      })
    ).toEqual({ type: "none" })
  })
})

const firma = testTaxDocumentReplacingReceiptContent().buyer ?? {
  name: "",
  address: "",
  vatNumber: null,
}

const partyOf25000 = (
  row: Parameters<typeof testPaymentDocumentFactsRow>[0] = {},
  account: Parameters<typeof testAccountDocumentFacts>[0] = {}
) =>
  keypadSale(
    {
      amount: NonNegativeInteger(2_500_000),
      claims: [testFactsRowClaim("card", { amount: 2_500_000 })],
      inputJson: z.encode(TaxDocumentInputJson, {
        deviceId: testPhone,
        givenAt: TimestampMs(2_500),
        lineRates: [],
        buyer: "none",
      }),
      ...row,
    },
    { vatPayer: true, ...account }
  )

const partysReceiptContent = testReceiptWithoutBuyerContent()

const partysReceipt = testIssuedDocumentRow(partysReceiptContent, testPhone)

const partysTaxDocument = testIssuedDocumentRow(
  testTaxDocumentReplacingReceiptContent(),
  testPhone,
  { replacedDocumentId: partysReceipt.id }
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
    originalDocumentId: partysReceipt.id,
  }
)

describe("standingDocumentRows", () => {
  test("a receipt a tax document replaced no longer stands, and the tax document does", () => {
    expect(
      standingDocumentRows([partysReceipt, partysTaxDocument]).map(
        (document) => document.id
      )
    ).toEqual([partysTaxDocument.id])
  })

  test("a document an earlier version wrote, which names no receipt in its row or its content, still reads, stands and prints no Nahrazuje", () => {
    const { replacedNumber: _, ...asAnEarlierVersionWroteIt } =
      testTaxDocumentReplacingReceiptContent()
    const written = {
      ...partysTaxDocument,
      contentJson: JSON.stringify(asAnEarlierVersionWroteIt),
      replacedDocumentId: null,
    }
    const content = readSaleDocumentContent(written.contentJson)

    expect(content).toMatchObject({ kind: "fullTaxDocument" })
    expect(standingDocumentRows([written])).toEqual([written])
    expect(
      content === null
        ? []
        : documentText(content, { type: "none" }).facts.map(
            (fact) => fact.label
          )
    ).toEqual(["Číslo", "Vystaveno"])
  })
})

describe("soleStandingReceiptWithoutBuyer", () => {
  test("is the receipt without a buyer that is the payment's only standing document, and it can be replaced", () => {
    expect(soleStandingReceiptWithoutBuyer([partysReceipt])).toMatchObject({
      id: partysReceipt.id,
      content: { number: "K7QM-2027-000041" },
      isReplaceable: true,
    })
  })

  test("cannot be replaced once a refund corrected it", () => {
    expect(
      soleStandingReceiptWithoutBuyer([partysReceipt, refundOfTheReceipt])
    ).toMatchObject({ id: partysReceipt.id, isReplaceable: false })
  })

  test("is none while two documents stand", () => {
    const duplicate = testIssuedDocumentRow(
      testReceiptWithoutBuyerContent({ number: "B2XR-2027-000007" }),
      testTill
    )

    expect(
      soleStandingReceiptWithoutBuyer([partysReceipt, duplicate])
    ).toBeNull()
  })

  test("is the receipt left standing once the other of two receipts was cancelled, and none once both were", () => {
    const duplicate = testIssuedDocumentRow(
      testReceiptWithoutBuyerContent({ number: "B2XR-2027-000007" }),
      testTill
    )
    const cancelOf = (number: string, originalDocumentId: TaxDocumentId) =>
      testIssuedDocumentRow(
        testCorrectiveDocumentContent({
          kind: "refundReceipt",
          number,
          reason: "duplicate",
          refundMethod: null,
        }),
        testTill,
        { originalDocumentId }
      )
    const duplicateCancelled = [
      partysReceipt,
      duplicate,
      cancelOf("B2XR-2027-000008", duplicate.id),
    ]

    expect(soleStandingReceiptWithoutBuyer(duplicateCancelled)).toMatchObject({
      id: partysReceipt.id,
      isReplaceable: true,
    })
    expect(
      soleStandingReceiptWithoutBuyer([
        ...duplicateCancelled,
        cancelOf("B2XR-2027-000009", partysReceipt.id),
      ])
    ).toBeNull()
  })

  test("is none for a simplified document, a non-payer's receipt, a full tax document and a receipt already replaced", () => {
    expect(soleStandingReceiptWithoutBuyer([payersDocument])).toBeNull()
    expect(
      soleStandingReceiptWithoutBuyer([
        testIssuedDocumentRow(testDocumentContent({ kind: "receipt" })),
      ])
    ).toBeNull()
    expect(
      soleStandingReceiptWithoutBuyer([
        testIssuedDocumentRow(testTaxDocumentReplacingReceiptContent()),
      ])
    ).toBeNull()
    expect(
      soleStandingReceiptWithoutBuyer([partysReceipt, partysTaxDocument])
    ).toBeNull()
  })
})

describe("draftTaxDocumentReplacing", () => {
  test("drafts a full tax document for the buyer that names the receipt, each line at its rate, and gives the buyer in place of none", () => {
    expect(
      draftTaxDocumentReplacing(partysReceiptContent, partyOf25000(), firma)
    ).toMatchObject({
      input: { deviceId: testPhone, lineRates: [], buyer: firma },
      draft: {
        kind: "fullTaxDocument",
        replacedNumber: "K7QM-2027-000041",
        buyer: firma,
        lines: [{ ratePercentage: 2100, unitAmountWithoutVat: 2_066_116 }],
        recap: [{ base: 2_066_116, tax: 433_884, total: 2_500_000 }],
        goodsTotal: 2_500_000,
      },
    })
  })

  test("drafts none once the account stopped being a VAT payer, or the rate of a line was removed", () => {
    expect(
      draftTaxDocumentReplacing(
        partysReceiptContent,
        partyOf25000({}, { vatPayer: false }),
        firma
      )
    ).toBeNull()
    expect(
      draftTaxDocumentReplacing(
        partysReceiptContent,
        { ...partyOf25000(), taxRates: [] },
        firma
      )
    ).toBeNull()
  })

  test("drafts none when the goods no longer add up to the receipt's total", () => {
    expect(
      draftTaxDocumentReplacing(
        { ...partysReceiptContent, goodsTotal: 2_400_000 },
        partyOf25000(),
        firma
      )
    ).toBeNull()
  })

  test("drafts none for a payment whose input has not arrived", () => {
    expect(
      draftTaxDocumentReplacing(
        partysReceiptContent,
        partyOf25000({ inputJson: null }),
        firma
      )
    ).toBeNull()
  })
})

describe("derivePaymentDocumentsView: a tax document after a receipt without a buyer", () => {
  const partysView = (
    documents: ReadonlyArray<ReturnType<typeof testIssuedDocumentRow>>,
    facts = partyOf25000()
  ) => view({ documents, facts })

  test("offers a tax document for the receipt that is the payment's only document", () => {
    expect(partysView([partysReceipt])).toMatchObject({
      receiptReplacement: { type: "offered", receiptId: partysReceipt.id },
    })
  })

  test("offers none for a simplified document or a full tax document", () => {
    expect(view({ documents: [payersDocument] })).toMatchObject({
      receiptReplacement: { type: "none" },
    })
    expect(
      partysView([
        testIssuedDocumentRow(testTaxDocumentReplacingReceiptContent()),
      ])
    ).toMatchObject({ receiptReplacement: { type: "none" } })
  })

  test("shows the receipt and the tax document that replaced it as one standing document, with no cancel and no second offer", () => {
    expect(partysView([partysReceipt, partysTaxDocument])).toMatchObject({
      documents: [
        {
          content: { number: "K7QM-2027-000041" },
          replacedByNumber: "K7QM-2027-000047",
          isCancellable: false,
          isStanding: false,
        },
        {
          content: { number: "K7QM-2027-000047" },
          replacedByNumber: null,
          isCancellable: false,
          isStanding: true,
        },
      ],
      standingDocuments: 1,
      moneyWithoutDocument: 0,
      owed: { type: "none" },
      receiptReplacement: { type: "none" },
    })
  })

  test("two tax documents two devices issued for one receipt both stand, and each can be cancelled", () => {
    const tabletsTaxDocument = testIssuedDocumentRow(
      testTaxDocumentReplacingReceiptContent({ number: "B2XR-2027-000003" }),
      testTill,
      { replacedDocumentId: partysReceipt.id }
    )

    expect(
      partysView([partysReceipt, partysTaxDocument, tabletsTaxDocument])
    ).toMatchObject({
      documents: [
        { replacedByNumber: "K7QM-2027-000047", isCancellable: false },
        { isCancellable: true },
        { isCancellable: true },
      ],
      standingDocuments: 2,
    })
  })

  test("sends a receipt a refund corrected outside the app", () => {
    expect(partysView([partysReceipt, refundOfTheReceipt])).toMatchObject({
      receiptReplacement: { type: "issueOutsideApp" },
    })
  })

  test("sends a receipt whose tax document would not match it outside the app", () => {
    expect(
      partysView([partysReceipt], partyOf25000({}, { vatPayer: false }))
    ).toMatchObject({ receiptReplacement: { type: "issueOutsideApp" } })
    expect(
      partysView([partysReceipt], partyOf25000({ keypadTaxRateId: null }))
    ).toMatchObject({ receiptReplacement: { type: "issueOutsideApp" } })
  })

  test("still offers the tax document over an input of a newer app, whose save answers to update the app", () => {
    expect(
      partysView(
        [partysReceipt],
        partyOf25000({ inputJson: '{"deviceId":"of a newer app"}' })
      )
    ).toMatchObject({
      receiptReplacement: { type: "offered", receiptId: partysReceipt.id },
    })
  })

  test("says the tax document is corrected outside the app when a refund corrected the receipt it replaced", () => {
    expect(
      partysView([partysReceipt, refundOfTheReceipt, partysTaxDocument])
    ).toMatchObject({
      standingDocuments: 1,
      receiptReplacement: { type: "correctOutsideApp" },
    })
  })
})

describe("surplusCorrectionIds", () => {
  const original = testIssuedDocumentRow(testDocumentContent())
  const correctionOf = (
    number: string,
    issuedAtTime: string,
    content: Parameters<typeof testCorrectiveDocumentContent>[0],
    refundId: RefundId | null
  ) =>
    testIssuedDocumentRow(
      testCorrectiveDocumentContent({ number, issuedAtTime, ...content }),
      testPhone,
      { refundId, originalDocumentId: original.id }
    )
  const wholeCancel: Partial<CorrectiveDocumentContent> = {
    reason: "duplicate",
    refundMethod: null,
    lines: [],
    recap: [
      {
        ratePercentage: 2100,
        rateName: "Základní",
        base: -5_372,
        tax: -1_128,
        total: -6_500,
      },
      {
        ratePercentage: 1200,
        rateName: "Snížená",
        base: -8_036,
        tax: -964,
        total: -9_000,
      },
    ],
    total: -15_500,
  }
  const croissantRefund = createIdFromString<"Refund">("croissant") as RefundId

  test("finds nothing for corrections within what the document listed", () => {
    expect(
      surplusCorrectionIds([
        original,
        correctionOf("K7QM-2027-000045", "10:00", {}, croissantRefund),
      ])
    ).toEqual(new Set())
  })

  test("a document cancelled twice: the later cancel is the surplus", () => {
    const later = correctionOf("B2XR-2027-000009", "10:05", wholeCancel, null)

    expect(
      surplusCorrectionIds([
        original,
        later,
        correctionOf("K7QM-2027-000045", "10:00", wholeCancel, null),
      ])
    ).toEqual(new Set([later.id]))
  })

  test("a refund corrected twice: the later correction is the surplus", () => {
    const later = correctionOf("B2XR-2027-000009", "10:05", {}, croissantRefund)

    expect(
      surplusCorrectionIds([
        original,
        correctionOf("K7QM-2027-000045", "10:00", {}, croissantRefund),
        later,
      ])
    ).toEqual(new Set([later.id]))
  })

  test("of two corrections of one refund issued in the same minute, the one whose number sorts first by its characters stands, in whatever order they arrive", () => {
    const first = correctionOf("CH3K-2027-000045", "10:00", {}, croissantRefund)
    const second = correctionOf(
      "HZ7M-2027-000045",
      "10:00",
      {},
      croissantRefund
    )

    for (const documents of [
      [original, first, second],
      [original, second, first],
    ]) {
      expect(surplusCorrectionIds(documents)).toEqual(new Set([second.id]))
    }
  })

  test("a cancel beside a refund's correction corrects more than the document listed, and is the surplus", () => {
    const cancel = correctionOf("B2XR-2027-000009", "10:05", wholeCancel, null)

    expect(
      surplusCorrectionIds([
        original,
        correctionOf("K7QM-2027-000045", "10:00", {}, croissantRefund),
        cancel,
      ])
    ).toEqual(new Set([cancel.id]))
  })
})

describe("documentEet", () => {
  const issuedAt = TimestampMs(Date.parse(testDocumentIssuedAt))
  const sending = {
    type: "sending",
    printableAt: TimestampMs(issuedAt + EET_PRINT_WAIT_MS),
  } as const

  test("is the POK once EET confirmed the sale or the reversal", () => {
    expect(
      documentEet({
        issuedAt,
        report: testEetReport({ pok: "pok-1" }),
        reported: true,
      })
    ).toEqual({ type: "confirmed", pok: "pok-1" })
  })

  test("counts its 10 s from when this device first saw it when that was earlier, as when another device's clock pushed the document's createdAt ahead", () => {
    const aheadBy = 60_000
    const pushedAhead = documentEet({
      issuedAt: TimestampMs(issuedAt + aheadBy),
      report: undefined,
      reported: true,
    })
    const seenHere = documentEetSeenAt(pushedAhead, issuedAt)

    expect(seenHere).toEqual(sending)
    expect(
      documentEetAt(seenHere, new Date(issuedAt + EET_PRINT_WAIT_MS))
    ).toEqual({ type: "waiting" })
    // Seen only after it was issued: the 10 s still count from its issue.
    expect(documentEetSeenAt(sending, issuedAt + 5_000)).toEqual(sending)
    expect(
      documentEetSeenAt({ type: "confirmed", pok: "pok-1" }, issuedAt)
    ).toEqual({ type: "confirmed", pok: "pok-1" })
  })

  test("is sending until 10 s after the document was issued, while nothing says EET is out", () => {
    expect(
      documentEet({ issuedAt, report: testEetReport(), reported: true })
    ).toEqual(sending)
    expect(
      documentEet({ issuedAt, report: undefined, reported: true })
    ).toEqual(sending)
    expect(
      documentEetAt(sending, new Date(issuedAt + EET_PRINT_WAIT_MS - 1))
    ).toEqual(sending)
    expect(
      documentEetAt(sending, new Date(issuedAt + EET_PRINT_WAIT_MS))
    ).toEqual({ type: "waiting" })
  })

  test.each([
    {
      name: "a failed attempt to retry",
      report: { lastAttemptResult: "retry" },
    },
    {
      name: "a sale EET rejected",
      report: { lastAttemptResult: "rejected" },
    },
    {
      name: "an unanswered attempt",
      report: { hadUnansweredAttempt: sqliteTrue },
    },
  ] as const)("is waiting at once after $name", ({ report }) => {
    expect(
      documentEet({ issuedAt, report: testEetReport(report), reported: true })
    ).toEqual({ type: "waiting" })
  })

  test("is none for a document EET does not report, and for a sale EET never sends", () => {
    expect(
      documentEet({ issuedAt, report: undefined, reported: false })
    ).toEqual({ type: "none" })
    expect(
      documentEet({
        issuedAt,
        report: testEetReport({ unsupportedReason: "beforeProductionStart" }),
        reported: true,
      })
    ).toEqual({ type: "none" })
  })
})

describe("saleDocumentEet", () => {
  const row = testIssuedDocumentRow(testDocumentContent())
  const document = testDocumentContent()
  const sale = (
    settledBy: string | null,
    pok: string | null,
    extraFrom: number | null = null
  ) => ({
    ...testEetSale({ pok }),
    accountTransactionId:
      settledBy === null ? null : testTransactionId(settledBy),
    extraFrom,
  })

  test("is the code of the sale that reports the document's settlement, once EET confirmed it", () => {
    expect(
      saleDocumentEet(row, document, [sale("card", null)], true)
    ).toMatchObject({ type: "sending" })
    expect(
      saleDocumentEet(row, document, [sale("card", "pok-1")], true)
    ).toEqual({ type: "confirmed", pok: "pok-1" })
  })

  test("is never the code of an extra money sale or of another settlement's sale", () => {
    expect(
      saleDocumentEet(
        row,
        document,
        [
          sale("card", "pok-extra", 0),
          sale("earlier-claim", "pok-earlier"),
          sale(null, "pok-unnamed"),
        ],
        true
      )
    ).toEqual({ type: "none" })
  })

  test("is none for a sale EET has under another number than the document's, and the code of one sent under its payment's id before documents numbered EET", () => {
    const sentUnder = (sequenceNumber: string) => ({
      ...sale("card", "pok-1"),
      sequenceNumber,
    })
    const paymentId = createIdFromString<"Payment">("payment")

    expect(
      saleDocumentEet(row, document, [sentUnder("K7QM-2027-000041")], true)
    ).toEqual({ type: "none" })
    expect(
      saleDocumentEet(row, document, [sentUnder(paymentId)], true)
    ).toEqual({ type: "confirmed", pok: "pok-1" })
  })

  test("waits for a sale not created yet only while EET is to report the payment", () => {
    expect(saleDocumentEet(row, document, [], true)).toMatchObject({
      type: "sending",
    })
    expect(saleDocumentEet(row, document, [], false)).toEqual({ type: "none" })
  })
})

describe("correctionEet", () => {
  const refundId = createIdFromString<"Refund">("refund") as RefundId
  const correction = testIssuedDocumentRow(
    testCorrectiveDocumentContent(),
    testPhone,
    { refundId }
  )
  const sales = [
    {
      ...testEetSale({ pok: "pok-sale" }),
      accountTransactionId: testTransactionId("card"),
      extraFrom: null,
    },
  ]

  test("is its refund's reversal, due while the payment has a sale EET is sent", () => {
    expect(correctionEet(correction, sales, [])).toMatchObject({
      type: "sending",
    })
    expect(
      correctionEet(correction, sales, [
        { ...testEetReport({ pok: "pok-reversal" }), refundId },
      ])
    ).toEqual({ type: "confirmed", pok: "pok-reversal" })
    expect(correctionEet(correction, [], [])).toEqual({ type: "none" })
  })

  test("is none for a cancellation, which has no refund to reverse", () => {
    expect(correctionEet({ ...correction, refundId: null }, sales, [])).toEqual(
      { type: "none" }
    )
  })
})

describe("issuedDocumentOf", () => {
  const refundId = createIdFromString<"Refund">("refund") as RefundId
  const sales = [
    {
      ...testEetSale({ pok: "pok-sale" }),
      accountTransactionId: testTransactionId("card"),
      extraFrom: null,
    },
  ]
  const reversals = [{ ...testEetReport({ pok: "pok-reversal" }), refundId }]
  const of = (document: Parameters<typeof issuedDocumentOf>[0]["document"]) =>
    issuedDocumentOf({
      document,
      salesOfPayment: sales,
      reversalsOfPayment: reversals,
      eetDue: true,
      showsEetCode: true,
    })

  test("reads a sale under its sale's code and a correction under its refund's reversal", () => {
    expect(of(payersDocument)).toMatchObject({
      id: payersDocument.id,
      eet: { type: "confirmed", pok: "pok-sale" },
    })
    expect(
      of(
        testIssuedDocumentRow(testCorrectiveDocumentContent(), testPhone, {
          refundId,
        })
      )
    ).toMatchObject({ eet: { type: "confirmed", pok: "pok-reversal" } })
  })

  test("is null for a content this version cannot read", () => {
    expect(of({ ...payersDocument, contentJson: "{" })).toBeNull()
  })

  test("shows no EET row while documents do not show the POK, read as it is drawn", () => {
    expect(
      issuedDocumentOf({
        document: payersDocument,
        salesOfPayment: sales,
        reversalsOfPayment: reversals,
        eetDue: true,
        showsEetCode: false,
      })
    ).toMatchObject({ eet: { type: "none" } })
  })
})

describe("documentTotal", () => {
  test("is a sale's goods and a correction's negative difference", () => {
    const sale = testDocumentContent()
    const correction = testCorrectiveDocumentContent()
    expect(documentTotal(sale)).toBe(sale.goodsTotal)
    expect(documentTotal(correction)).toBe(correction.total)
    expect(correction.total).toBeLessThan(0)
  })
})

describe("documentSeriesRanges", () => {
  const document = (serial: number, codeIndex: number | null = 1) => ({
    deviceId: "till",
    year: 2027,
    codeIndex: codeIndex === null ? null : NumberingCodeIndex(codeIndex),
    period: codeIndex === null ? null : "2027",
    serial,
  })

  test("names each series by its code and counts the serials none of its documents holds", () => {
    expect(
      documentSeriesRanges([
        document(301),
        document(302),
        document(305),
        document(61, 2),
        document(62, 2),
      ])
    ).toEqual([
      { label: "A", first: 301, last: 305, missing: 2 },
      { label: "B", first: 61, last: 62, missing: 0 },
    ])
  })

  test("names a series numbered before codes by its year", () => {
    expect(documentSeriesRanges([document(7, null)])).toEqual([
      { label: "2027", first: 7, last: 7, missing: 0 },
    ])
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
    const broughtLess = testPaymentDocumentFactsRow({
      name: "brought-less",
      claims: [transferOf(3_000)],
    })
    const twice = createIdFromString<"Payment">("twice") as PaymentId

    expect(
      derivePaymentDocumentMarks({
        undocumented: [withoutRate, broughtLess],
        twiceDocumented: [{ paymentId: twice }],
        twiceCorrected: [],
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
        twiceCorrected: [],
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

describe("readDocumentContent", () => {
  test("reads a document stored before the footer existed as one without a footer", () => {
    const sale = testDocumentContent()
    const correction = testCorrectiveDocumentContent()
    expect(sale).not.toHaveProperty("footer")

    expect(readDocumentContent(JSON.stringify(sale))).toEqual(sale)
    expect(readDocumentContent(JSON.stringify(correction))).toEqual(correction)
    expect(
      documentText(sale, { type: "none" }).footer.length +
        documentText(correction, { type: "none" }).footer.length
    ).toBe(0)
  })

  test("reads a document's footer back as it was frozen", () => {
    const sale = testDocumentContent({ footer: "Děkujeme!\nWi-Fi: lipa" })

    expect(
      readDocumentContent(z.encode(TaxDocumentContentJson, sale))
    ).toMatchObject({ footer: "Děkujeme!\nWi-Fi: lipa" })
  })
})
