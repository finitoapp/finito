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
import { holdingsOf } from "./tax-document-holding-utils.ts"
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
  recordedTransactionId: testTransactionId(name),
  deviceId: testTill,
  claimedAt: TimestampMs(claimedAt),
  kind: "cardSwitchio",
  correctedFrom: null,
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
      lines: other.lines,
    })),
  })

const totalsOf = (state: ReturnType<typeof stateOf>) =>
  state.type === "none"
    ? null
    : {
        total: state.correction.draft.total,
        recap: state.correction.draft.recap.map((row) => row.total),
      }

const pizzaAndFiftyOfTheTiramisu = testDocumentContent({
  lines: [
    {
      itemId: "pizza",
      catalogItemId: null,
      name: "Pizza",
      quantity: 1,
      unitAmount: 25_000,
      amount: 25_000,
      discount: 0,
      ratePercentage: 2100,
      rateName: "Základní",
    },
    {
      itemId: "tiramisu",
      catalogItemId: null,
      name: "Tiramisu",
      quantity: 2,
      unitAmount: 20_000,
      amount: 5_000,
      discount: 0,
      partOf: 40_000,
      ratePercentage: 1200,
      rateName: "Snížená",
    },
  ],
  recap: [
    {
      ratePercentage: 2100,
      rateName: "Základní",
      base: 20_661,
      tax: 4_339,
      total: 25_000,
    },
    {
      ratePercentage: 1200,
      rateName: "Snížená",
      base: 4_464,
      tax: 536,
      total: 5_000,
    },
  ],
  goodsTotal: 30_000,
  paid: 30_000,
})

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
        address: "Dlouhá 1, 110 00 Praha 1",
        vatNumber: null,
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
      corrects: "lines",
      lines: [{ name: "Degustační menu", amount: -121_000, partOf: 1_240_000 }],
      recap: [
        { ratePercentage: 2100, base: -100_000, tax: -21_000, total: -121_000 },
      ],
      total: -121_000,
    })
  })

  test("31 Kč by amount across 21 % and 12 % corrects -13,00 and -18,00", () => {
    expect(draft(refundOf("31-crowns", { amount: 3_100 }))).toMatchObject({
      corrects: "partOfPayment",
      lines: [],
      recap: [
        { ratePercentage: 2100, base: -1_074, tax: -226, total: -1_300 },
        { ratePercentage: 1200, base: -1_607, tax: -193, total: -1_800 },
      ],
      total: -3_100,
    })
  })

  test("a part by amount of a one-item document lists the item as a part, and the item can still be refunded for the rest", () => {
    const food = testDocumentContent({
      lines: [
        {
          itemId: "food",
          catalogItemId: null,
          name: "Jídlo",
          quantity: 1,
          unitAmount: 5_500,
          amount: 5_500,
          discount: 0,
          ratePercentage: 1200,
          rateName: "Snížená",
        },
      ],
      recap: [
        {
          ratePercentage: 1200,
          rateName: "Snížená",
          base: 4_911,
          tax: 589,
          total: 5_500,
        },
      ],
      goodsTotal: 5_500,
      paid: 5_500,
    })
    const part = draft(refundOf("part", { amount: 2_500 }), { original: food })
    if (part === null) throw new Error("Nothing to correct.")
    expect(part).toMatchObject({
      corrects: "lines",
      lines: [{ name: "Jídlo", quantity: -1, amount: -2_500, partOf: 5_500 }],
      recap: [{ ratePercentage: 1200, base: -2_232, tax: -268, total: -2_500 }],
      total: -2_500,
    })

    expect(
      draftRefundCorrection({
        original: food,
        earlierCorrections: [part],
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: refundOf("the-food", {
          amount: 3_000,
          lines: [{ itemId: "food", quantity: 1, amount: 3_000 }],
        }),
      })
    ).toMatchObject({
      corrects: "lines",
      lines: [{ name: "Jídlo", quantity: -1, amount: -3_000 }],
      total: -3_000,
    })
  })

  test("a refund by amount of all the document lists takes back its lines, and after an earlier correction only the rest of the payment", () => {
    expect(draft(refundOf("everything", { amount: 15_500 }))).toMatchObject({
      corrects: "lines",
      lines: [
        { name: "Espresso", quantity: -1, amount: -6_500 },
        { name: "Croissant", quantity: -2, amount: -9_000 },
      ],
      recap: [
        { ratePercentage: 2100, base: -5_372, tax: -1_128, total: -6_500 },
        { ratePercentage: 1200, base: -8_036, tax: -964, total: -9_000 },
      ],
      total: -15_500,
    })

    const croissantBack = draft(oneCroissant)
    if (croissantBack === null) throw new Error("Nothing to correct.")
    expect(
      draftRefundCorrection({
        original: espressoAndCroissants,
        earlierCorrections: [croissantBack],
        aboveGoodsLeft: 0,
        returnsEverything: true,
        refund: refundOf("the-rest", { amount: 11_000 }),
      })
    ).toMatchObject({ corrects: "partOfPayment", lines: [], total: -11_000 })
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

  test("0,2 t refunded after 0,1 t of 0,3 t corrects exactly 0,2 t", () => {
    const original = testDocumentContent({
      lines: [
        {
          itemId: "gravel",
          catalogItemId: null,
          name: "Kamenivo 4/8",
          quantity: 0.3,
          unit: "TNE",
          unitAmount: 52_000,
          amount: 15_600,
          discount: 0,
          ratePercentage: 2100,
          rateName: "Základní",
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: 12_893,
          tax: 2_707,
          total: 15_600,
        },
      ],
      goodsTotal: 15_600,
      paid: 15_600,
    })
    const gravelBack = (quantity: number, amount: number) =>
      refundOf(`gravel-${quantity}`, {
        amount,
        lines: [{ itemId: "gravel", quantity, amount }],
      })
    const earlier = draft(gravelBack(0.1, 5_200), { original })
    if (earlier === null) throw new Error("No correction.")

    expect(
      draftRefundCorrection({
        original,
        earlierCorrections: [earlier],
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: gravelBack(0.2, 10_400),
      })
    ).toMatchObject({
      lines: [{ quantity: -0.2, unit: "TNE", amount: -10_400 }],
    })
  })

  test("the Tiramisu line refunded for 200 Kč from a document that lists 50,00 of it corrects -50,00 of the Tiramisu, and the other 150,00 as a refund by amount at the Pizza's rate", () => {
    expect(
      draft(
        refundOf("tiramisu-line", {
          amount: 20_000,
          lines: [{ itemId: "tiramisu", quantity: 1, amount: 20_000 }],
        }),
        { original: pizzaAndFiftyOfTheTiramisu }
      )
    ).toEqual({
      ...draft(oneCroissant),
      corrects: "linesAndPartOfPayment",
      lines: [
        {
          ...pizzaAndFiftyOfTheTiramisu.lines[1],
          quantity: -1,
          amount: -5_000,
          discount: 0,
        },
      ],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: -12_397,
          tax: -2_603,
          total: -15_000,
        },
        {
          ratePercentage: 1200,
          rateName: "Snížená",
          base: -4_464,
          tax: -536,
          total: -5_000,
        },
      ],
      total: -20_000,
    })
  })

  test("two pizzas refunded from a document that lists one correct one pizza, and the rest as a refund by amount within what the document still holds", () => {
    expect(
      draft(
        refundOf("two-pizzas", {
          amount: 50_000,
          lines: [{ itemId: "pizza", quantity: 2, amount: 50_000 }],
        }),
        { original: pizzaAndFiftyOfTheTiramisu }
      )
    ).toMatchObject({
      corrects: "linesAndPartOfPayment",
      lines: [{ name: "Pizza", quantity: -1, amount: -25_000 }],
      recap: [
        { ratePercentage: 2100, total: -25_000 },
        { ratePercentage: 1200, base: -4_464, tax: -536, total: -5_000 },
      ],
      total: -30_000,
    })
  })

  test("a refund by items after one by amount corrects no more than its line's rate still holds", () => {
    const byAmount = draft(refundOf("by-amount", { amount: 15_000 }))
    if (byAmount === null) throw new Error("Nothing to correct.")

    expect(
      draftRefundCorrection({
        original: espressoAndCroissants,
        earlierCorrections: [byAmount],
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: oneCroissant,
      })
    ).toMatchObject({
      corrects: "linesAndPartOfPayment",
      lines: [{ name: "Croissant", amount: -290 }],
      recap: [
        { ratePercentage: 2100, base: -174, tax: -36, total: -210 },
        { ratePercentage: 1200, base: -259, tax: -31, total: -290 },
      ],
      total: -500,
    })
  })

  test("a refund by items after one by amount corrects by amount what the line's rate no longer holds, so 250 of 300 refunded leaves the document holding 50,00", () => {
    const issued = (
      correction: CorrectiveDocumentDraft | null,
      number: string
    ): CorrectiveDocumentContent => {
      if (correction === null) throw new Error("Nothing corrected.")
      return {
        ...correction,
        number,
        issuedOn: "2027-03-16",
        issuedAtTime: "10:00",
      }
    }
    const fifty = issued(
      draft(refundOf("fifty", { amount: 5_000 }), {
        original: pizzaAndFiftyOfTheTiramisu,
      }),
      "K7QM-2027-000046"
    )
    const tiramisu = issued(
      draftRefundCorrection({
        original: pizzaAndFiftyOfTheTiramisu,
        earlierCorrections: [fifty],
        aboveGoodsLeft: 0,
        returnsEverything: false,
        refund: refundOf("tiramisu", {
          amount: 20_000,
          lines: [{ itemId: "tiramisu", quantity: 1, amount: 20_000 }],
        }),
      }),
      "K7QM-2027-000047"
    )

    expect(fifty.recap).toEqual([
      expect.objectContaining({
        ratePercentage: 2100,
        base: -3_444,
        tax: -723,
        total: -4_167,
      }),
      expect.objectContaining({
        ratePercentage: 1200,
        base: -744,
        tax: -89,
        total: -833,
      }),
    ])
    expect(tiramisu).toMatchObject({
      corrects: "linesAndPartOfPayment",
      lines: [{ name: "Tiramisu", amount: -4_167, partOf: 40_000 }],
      recap: [
        { ratePercentage: 2100, total: -15_833 },
        { ratePercentage: 1200, total: -4_167 },
      ],
      total: -20_000,
    })
    expect(holdingsOf(pizzaAndFiftyOfTheTiramisu, [fifty, tiramisu])).toEqual([
      expect.objectContaining({ ratePercentage: 2100, total: 5_000 }),
      expect.objectContaining({
        ratePercentage: 1200,
        base: 0,
        tax: 0,
        total: 0,
      }),
    ])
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

  test("the change a document calls an overpayment, refunded as the tip, leaves the goods refunded with it corrected in full", () => {
    const goods = refundOf("goods", { amount: 15_500 })
    const tip = refundOf("tip", { amount: 4_500, isTip: true })

    expect(
      totalsOf(
        stateOf({
          refund: goods,
          refunds: [goods, tip],
          documents: [
            testIssuedDocumentRow(
              testDocumentContent({ overpayment: 4_500, paid: 20_000 })
            ),
          ],
          claims: [claim("card", 20_000)],
        })
      )
    ).toMatchObject({ total: -15_500 })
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
