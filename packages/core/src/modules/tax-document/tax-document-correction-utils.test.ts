import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import {
  testDocumentContent,
  testDocumentId,
  testIssuedDocumentRow,
  testNonPayerDocumentContent,
  testPhone,
  testTill,
  testTransactionId,
} from "../../testing/tax-documents.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  deriveRefundCorrectionState,
  draftRefundCorrection,
  type RefundCorrectionFacts,
  type RefundWithLines,
} from "./tax-document-correction-utils.ts"
import type { SettlementClaim } from "./tax-document-settlement-utils.ts"
import type {
  CorrectiveDocumentContent,
  CorrectiveDocumentDraft,
  SaleDocumentContent,
} from "./tax-document-types.ts"

const refundedAt = TimestampMs(Date.parse("2027-03-16T09:12:00.000Z"))
const paymentId = createIdFromString<"Payment">("payment") as PaymentId

const refundOf = (
  name: string,
  refund: Partial<RefundWithLines> = {}
): RefundWithLines => ({
  id: createIdFromString<"Refund">(name) as RefundId,
  amount: 4_500,
  method: "cashRegister",
  refundedAt,
  isTip: false,
  lines: [],
  ...refund,
})

const oneCroissant = refundOf("one-croissant", {
  lines: [{ itemId: "croissant", quantity: 1, amount: 4_500 }],
})

const espressoAndCroissants = testDocumentContent()

const draft = (
  refund: RefundWithLines,
  {
    original = espressoAndCroissants,
    aboveGoodsLeft = 0,
  }: {
    readonly original?: SaleDocumentContent
    readonly aboveGoodsLeft?: number
  } = {}
) =>
  draftRefundCorrection({
    original,
    earlierCorrections: [],
    aboveGoodsLeft,
    returnsEverything: false,
    refund,
  })

const claim = (
  name: string,
  money: number,
  claimedAt = 2_000
): SettlementClaim => ({
  accountTransactionId: testTransactionId(name),
  deviceId: testTill,
  claimedAt: TimestampMs(claimedAt),
  kind: "cardSwitchio",
  money,
})

const correctionRow = (
  draftOfIt: CorrectiveDocumentDraft,
  {
    number,
    refundId,
    originalDocumentId,
  }: {
    readonly number: string
    readonly refundId: RefundId | null
    readonly originalDocumentId: ReturnType<typeof testDocumentId>
  }
) => ({
  ...testIssuedDocumentRow(
    {
      ...draftOfIt,
      number,
      issuedOn: "2027-03-16",
      issuedAtTime: "10:00",
    },
    testTill,
    { refundId, originalDocumentId }
  ),
})

const stateOf = ({
  refund,
  documents = [testIssuedDocumentRow(espressoAndCroissants)],
  claims = [claim("card", 15_500)],
  refunds = [refund],
  deviceId = testPhone,
  issuesCorrection = true,
}: {
  readonly refund: RefundWithLines
  readonly documents?: RefundCorrectionFacts["documentsOfPayment"]
  readonly claims?: ReadonlyArray<SettlementClaim>
  readonly refunds?: ReadonlyArray<RefundWithLines>
  readonly deviceId?: RefundCorrectionFacts["refund"]["deviceId"]
  readonly issuesCorrection?: boolean
}) =>
  deriveRefundCorrectionState({
    refund: { ...refund, paymentId, deviceId, issuesCorrection },
    documentsOfPayment: documents,
    claims,
    refundsOfPayment: refunds.map((other) => ({
      id: other.id,
      amount: other.amount,
      refundedAt: other.refundedAt,
      isTip: other.isTip,
      byItems: other.lines.length > 0,
    })),
  })

const totalsOf = (state: ReturnType<typeof stateOf>) =>
  state.type === "none"
    ? null
    : {
        total: state.correction.draft.total,
        recap: state.correction.draft.recap.map((row) => row.total),
      }

describe("draftRefundCorrection", () => {
  test("one refunded croissant corrects its line at 12 %: -40,18 / -4,82 / -45,00", () => {
    expect(draft(oneCroissant)).toEqual({
      kind: "correctiveTaxDocument",
      originalNumber: "K7QM-2027-000042",
      correctedOn: "2027-03-16",
      reason: "refund",
      currency: "CZK",
      seller: espressoAndCroissants.seller,
      corrects: "lines",
      lines: [
        {
          itemId: "croissant",
          catalogItemId: null,
          name: "Croissant",
          quantity: -1,
          unitAmount: 4_500,
          amount: -4_500,
          discount: 0,
          ratePercentage: 1200,
          rateName: "Snížená",
        },
      ],
      recap: [
        {
          ratePercentage: 1200,
          rateName: "Snížená",
          base: -4_018,
          tax: -482,
          total: -4_500,
        },
      ],
      total: -4_500,
      refundMethod: "cash",
    })
  })

  test("a refund of the tip corrects nothing", () => {
    expect(draft(refundOf("tip", { amount: 1_000, isTip: true }))).toBeNull()
  })

  test("1 210 Kč by amount of the 12 400 Kč dinner corrects -1 000,00 / -210,00 / -1 210,00 and keeps its buyer", () => {
    const dinner = testDocumentContent({
      kind: "fullTaxDocument",
      number: "K7QM-2027-000040",
      buyer: {
        name: "Firma a.s.",
        seat: "Dlouhá 1, 110 00 Praha 1",
        dic: null,
      },
      lines: [
        {
          itemId: "menu",
          catalogItemId: null,
          name: "Degustační menu",
          quantity: 8,
          unitAmount: 155_000,
          unitAmountWithoutVat: 128_099,
          amount: 1_240_000,
          discount: 0,
          ratePercentage: 2100,
          rateName: "Základní",
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: 1_024_793,
          tax: 215_207,
          total: 1_240_000,
        },
      ],
      goodsTotal: 1_240_000,
      paid: 1_240_000,
    })

    expect(
      draft(refundOf("part-of-dinner", { amount: 121_000 }), {
        original: dinner,
      })
    ).toMatchObject({
      kind: "correctiveTaxDocument",
      originalNumber: "K7QM-2027-000040",
      buyer: { name: "Firma a.s." },
      corrects: "partOfPayment",
      lines: [],
      recap: [
        { ratePercentage: 2100, base: -100_000, tax: -21_000, total: -121_000 },
      ],
      total: -121_000,
    })
  })

  test("31 Kč by amount across 21 % and 12 % corrects -13,00 and -18,00", () => {
    expect(draft(refundOf("31-crowns", { amount: 3_100 }))).toMatchObject({
      recap: [
        { ratePercentage: 2100, base: -1_074, tax: -226, total: -1_300 },
        { ratePercentage: 1200, base: -1_607, tax: -193, total: -1_800 },
      ],
      total: -3_100,
    })
  })

  test("returns a line's share of its discount with it", () => {
    const discountedEspressos = testDocumentContent({
      lines: [
        {
          itemId: "espresso",
          catalogItemId: null,
          name: "Espresso",
          quantity: 2,
          unitAmount: 6_500,
          amount: 13_000,
          discount: -1_300,
          ratePercentage: 2100,
          rateName: "Základní",
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: 9_669,
          tax: 2_031,
          total: 11_700,
        },
      ],
      goodsTotal: 11_700,
    })

    expect(
      draft(
        refundOf("one-espresso", {
          amount: 5_850,
          lines: [{ itemId: "espresso", quantity: 1, amount: 5_850 }],
        }),
        { original: discountedEspressos }
      )
    ).toMatchObject({
      lines: [{ quantity: -1, amount: -6_500, discount: 650 }],
      total: -5_850,
    })
  })

  test("a refund by items after one by amount corrects no more than its line's rate still holds", () => {
    const byAmount = draft(refundOf("by-amount", { amount: 15_000 }))
    if (byAmount === null) throw new Error("Nothing to correct.")

    expect(
      draftRefundCorrection({
        original: espressoAndCroissants,
        earlierCorrections: [
          {
            ...byAmount,
            number: "K7QM-2027-000045",
            issuedOn: "2027-03-16",
            issuedAtTime: "10:00",
          },
        ],
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: oneCroissant,
      })
    ).toMatchObject({
      lines: [{ name: "Croissant", amount: -290 }],
      recap: [{ ratePercentage: 1200, total: -290 }],
      total: -290,
    })
  })

  test("the correction that empties a rate takes the rest of what the original stated, never a haléř of VAT more", () => {
    const threeLemonades = testDocumentContent({
      lines: [
        {
          itemId: "lemonade",
          catalogItemId: null,
          name: "Limonáda",
          quantity: 3,
          unitAmount: 1_000,
          amount: 3_000,
          discount: 0,
          ratePercentage: 2100,
          rateName: "Základní",
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: 2_479,
          tax: 521,
          total: 3_000,
        },
      ],
      goodsTotal: 3_000,
    })
    const onePiece = (name: string) =>
      refundOf(name, {
        amount: 1_000,
        lines: [{ itemId: "lemonade", quantity: 1, amount: 1_000 }],
      })
    const corrections: CorrectiveDocumentContent[] = []
    for (const name of ["first", "second", "third"]) {
      const correction = draftRefundCorrection({
        original: threeLemonades,
        earlierCorrections: corrections,
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: onePiece(name),
      })
      if (correction === null) throw new Error("Nothing to correct.")
      corrections.push({
        ...correction,
        number: `K7QM-2027-00005${corrections.length}`,
        issuedOn: "2027-03-16",
        issuedAtTime: "10:00",
      })
    }

    expect(corrections.map((correction) => correction.recap)).toEqual([
      [expect.objectContaining({ base: -826, tax: -174, total: -1_000 })],
      [expect.objectContaining({ base: -826, tax: -174, total: -1_000 })],
      [expect.objectContaining({ base: -827, tax: -173, total: -1_000 })],
    ])
  })

  test("a refund by amount corrects no more VAT and no more base than its rate still holds, so the refund after it never turns a sign", () => {
    const tenLinesOf = (unitAmount: number, base: number, tax: number) =>
      testDocumentContent({
        lines: Array.from({ length: 10 }, (_, index) => ({
          itemId: `lemonade-${index}`,
          catalogItemId: null,
          name: "Limonáda",
          quantity: 1,
          unitAmount,
          amount: unitAmount,
          discount: 0,
          ratePercentage: 2100,
          rateName: "Základní",
        })),
        recap: [
          {
            ratePercentage: 2100,
            rateName: "Základní",
            base,
            tax,
            total: base + tax,
          },
        ],
        goodsTotal: base + tax,
      })
    const recapsAfter = (
      original: SaleDocumentContent,
      amounts: ReadonlyArray<number>
    ) => {
      const corrections: CorrectiveDocumentContent[] = []
      for (const amount of amounts) {
        const correction = draftRefundCorrection({
          original,
          earlierCorrections: corrections,
          aboveGoodsLeft: 0,
          returnsEverything: false,
          refund: refundOf(`refund-of-${amount}`, { amount }),
        })
        if (correction === null) throw new Error("Nothing to correct.")
        corrections.push({
          ...correction,
          number: `K7QM-2027-00006${corrections.length}`,
          issuedOn: "2027-03-16",
          issuedAtTime: "10:00",
        })
      }
      return corrections.map((correction) =>
        correction.recap.map(({ base, tax, total }) => ({ base, tax, total }))
      )
    }

    expect(recapsAfter(tenLinesOf(4_900, 40_500, 8_500), [48_990, 10])).toEqual(
      [
        [{ base: -40_490, tax: -8_500, total: -48_990 }],
        [{ base: -10, tax: 0, total: -10 }],
      ]
    )
    expect(recapsAfter(tenLinesOf(102, 840, 180), [1_019, 1])).toEqual([
      [{ base: -840, tax: -179, total: -1_019 }],
      [{ base: 0, tax: -1, total: -1 }],
    ])
  })

  test("the kind follows the original, never the account: a tax document gets an Opravný daňový doklad and a receipt a Doklad o vrácení platby", () => {
    const kindAfter = (original: SaleDocumentContent) =>
      draft(oneCroissant, { original })?.kind

    expect(kindAfter(espressoAndCroissants)).toBe("correctiveTaxDocument")
    expect(kindAfter(testDocumentContent({ kind: "fullTaxDocument" }))).toBe(
      "correctiveTaxDocument"
    )
    expect(kindAfter(testNonPayerDocumentContent())).toBe("refundReceipt")
    expect(
      kindAfter(
        testNonPayerDocumentContent({
          kind: "receiptWithoutBuyer",
          seller: espressoAndCroissants.seller,
        })
      )
    ).toBe("refundReceipt")
  })

  test("a Doklad o vrácení platby holds no rate, no base and no VAT amount", () => {
    const fromAReceipt = draft(
      refundOf("espresso", {
        amount: 6_500,
        lines: [{ itemId: "espresso", quantity: 1, amount: 6_500 }],
      }),
      { original: testNonPayerDocumentContent() }
    )
    const byAmount = draft(refundOf("by-amount", { amount: 3_100 }), {
      original: testNonPayerDocumentContent(),
    })

    expect(fromAReceipt).toMatchObject({
      kind: "refundReceipt",
      lines: [{ name: "Espresso", ratePercentage: null, amount: -6_500 }],
      recap: [],
      total: -6_500,
    })
    expect(byAmount).toMatchObject({ recap: [], total: -3_100 })
  })
})

describe("deriveRefundCorrectionState", () => {
  test("a refund recorded by a device that issues corrective documents is due from that device", () => {
    expect(stateOf({ refund: oneCroissant })).toMatchObject({
      type: "due",
      owner: testPhone,
      ownerCouldIssueAt: refundedAt,
      correction: {
        paymentId,
        refundId: oneCroissant.id,
        originalDocumentId: testDocumentId("K7QM-2027-000042"),
        draft: { total: -4_500 },
      },
    })
    expect(stateOf({ refund: oneCroissant, deviceId: null })).toMatchObject({
      type: "due",
      owner: null,
    })
  })

  test("a refund without the mark is only offered", () => {
    expect(
      stateOf({ refund: oneCroissant, issuesCorrection: false })
    ).toMatchObject({
      type: "offered",
      correction: { draft: { total: -4_500 } },
    })
  })

  test("a refund of a payment without a document, or one already corrected, gets none", () => {
    expect(stateOf({ refund: oneCroissant, documents: [] })).toEqual({
      type: "none",
    })
    const original = testIssuedDocumentRow(espressoAndCroissants)
    const correction = draft(oneCroissant)
    if (correction === null) throw new Error("Nothing to correct.")
    expect(
      stateOf({
        refund: oneCroissant,
        documents: [
          original,
          correctionRow(correction, {
            number: "K7QM-2027-000045",
            refundId: oneCroissant.id,
            originalDocumentId: original.id,
          }),
        ],
      })
    ).toEqual({ type: "none" })
  })

  test("a tip-only refund and a refund of the money a second settlement brought each get no corrective document", () => {
    expect(
      stateOf({ refund: refundOf("tip", { amount: 1_000, isTip: true }) })
    ).toEqual({ type: "none" })
    expect(
      stateOf({
        refund: refundOf("second-settlement", { amount: 15_500 }),
        claims: [claim("card", 15_500), claim("transfer", 15_500, 3_000)],
      })
    ).toEqual({ type: "none" })
  })

  test("two refunds by amount that together would exceed the document correct no more than it lists", () => {
    const original = testIssuedDocumentRow(espressoAndCroissants)
    const first = refundOf("first", { amount: 10_000 })
    const second = refundOf("second", {
      amount: 10_000,
      refundedAt: TimestampMs(refundedAt + 60_000),
    })
    const firstCorrection = draft(first)
    if (firstCorrection === null) throw new Error("Nothing to correct.")

    expect(firstCorrection.total).toBe(-10_000)
    expect(
      totalsOf(
        stateOf({
          refund: second,
          refunds: [first, second],
          documents: [
            original,
            correctionRow(firstCorrection, {
              number: "K7QM-2027-000045",
              refundId: first.id,
              originalDocumentId: original.id,
            }),
          ],
        })
      )
    ).toEqual({ total: -5_500, recap: [-2_306, -3_194] })
  })

  test("money above the goods that arrives after a corrected refund comes back first, and a later refund of it corrects nothing", () => {
    const original = testIssuedDocumentRow(espressoAndCroissants)
    const first = refundOf("first", { amount: 10_000 })
    const second = refundOf("second", {
      amount: 15_500,
      refundedAt: TimestampMs(refundedAt + 60_000),
    })
    const firstCorrection = draft(first)
    if (firstCorrection === null) throw new Error("Nothing to correct.")

    expect(
      stateOf({
        refund: second,
        refunds: [first, second],
        claims: [claim("card", 15_500), claim("transfer", 15_500, 3_000)],
        documents: [
          original,
          correctionRow(firstCorrection, {
            number: "K7QM-2027-000045",
            refundId: first.id,
            originalDocumentId: original.id,
          }),
        ],
      })
    ).toEqual({ type: "none" })
  })

  test("a refund that returned money above the goods corrects nothing, and a later refund by amount corrects the goods it returns", () => {
    const first = refundOf("first", { amount: 10_000 })
    const second = refundOf("second", {
      amount: 15_500,
      refundedAt: TimestampMs(refundedAt + 60_000),
    })
    const paidTwice = [claim("card", 15_500), claim("transfer", 15_500, 1_500)]

    expect(
      stateOf({ refund: first, refunds: [first, second], claims: paidTwice })
    ).toEqual({ type: "none" })
    expect(
      totalsOf(
        stateOf({ refund: second, refunds: [first, second], claims: paidTwice })
      )
    ).toEqual({ total: -10_000, recap: [-4_194, -5_806] })
  })

  test("a bill's tip line comes back first and corrects nothing, and the goods after it are corrected", () => {
    const withATipLine = testIssuedDocumentRow(
      testDocumentContent({
        tipLines: [{ itemId: "tip", quantity: 1, amount: 2_000 }],
        tip: 2_000,
        paid: 17_500,
      })
    )
    const stateAfter = (amount: number) =>
      stateOf({
        refund: refundOf(`refund-of-${amount}`, { amount }),
        documents: [withATipLine],
        claims: [claim("card", 17_500)],
      })

    expect(stateAfter(2_000)).toEqual({ type: "none" })
    expect(totalsOf(stateAfter(3_100))).toEqual({
      total: -1_100,
      recap: [-461, -639],
    })
  })

  test("of two documents issued in the same minute, the one whose number sorts first by its characters is corrected, on every device", () => {
    const czech = testIssuedDocumentRow(
      testDocumentContent({ number: "CZ7M-2027-000001" })
    )
    const other = testIssuedDocumentRow(
      testDocumentContent({ number: "CH3K-2027-000001" }),
      testPhone
    )

    for (const documents of [
      [czech, other],
      [other, czech],
    ]) {
      expect(stateOf({ refund: oneCroissant, documents })).toMatchObject({
        correction: { draft: { originalNumber: "CH3K-2027-000001" } },
      })
    }
  })

  test("a refund while two documents stand corrects the one issued first", () => {
    const issuedFirst = testIssuedDocumentRow(espressoAndCroissants)
    const issuedLater = testIssuedDocumentRow(
      testDocumentContent({
        number: "B2XR-2027-000007",
        issuedAtTime: "09:07",
      }),
      testPhone
    )

    expect(
      stateOf({ refund: oneCroissant, documents: [issuedLater, issuedFirst] })
    ).toMatchObject({
      correction: {
        originalDocumentId: issuedFirst.id,
        draft: { originalNumber: "K7QM-2027-000042" },
      },
    })
  })

  test("waits while a correction of its original cannot be read, so it never corrects twice", () => {
    const original = testIssuedDocumentRow(espressoAndCroissants)
    const unreadable = {
      ...testIssuedDocumentRow(espressoAndCroissants, testPhone, {
        refundId: createIdFromString<"Refund">("other") as RefundId,
        originalDocumentId: original.id,
      }),
      id: testDocumentId("unreadable"),
      contentJson: '{"kind":"future"}',
    }

    expect(
      stateOf({ refund: oneCroissant, documents: [original, unreadable] })
    ).toEqual({ type: "none" })
  })
})
