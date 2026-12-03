import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { ItemId } from "../item/item-types.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import {
  type FrozenLine,
  lineKeypadPaymentPaid,
  linesBillPaymentPaid,
  type PaidLines,
  paidLinesAddUpTo,
  withGivenRates,
} from "./tax-document-line-utils.ts"

const standard = createIdFromString<"TaxRate">("standard") as TaxRateId
const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId

const frozen = (
  name: string,
  quantity: number,
  totalAmount: number,
  overrides: Partial<FrozenLine> = {}
): FrozenLine => ({
  itemId: createIdFromString<"Item">(name) as ItemId,
  catalogItemId: null,
  type: "catalogItem",
  name,
  unitAmount: Math.round(totalAmount / quantity),
  quantity,
  totalAmount,
  discountShare: null,
  taxRateId: reduced,
  ...overrides,
})

const espresso = frozen("Espresso", 1, 6_500, { taxRateId: standard })
const twoCroissants = frozen("Croissant", 2, 9_000)

const documented = (paid: PaidLines) => ({
  lines: paid.goods.map(({ taxRateId: _, ...line }) => ({
    ...line,
    ratePercentage: 1200,
    rateName: "Reduced",
  })),
  tipLines: [...paid.tips],
})

describe("linesBillPaymentPaid", () => {
  test("a payment of the whole bill paid every frozen line", () => {
    const paid = linesBillPaymentPaid([espresso, twoCroissants], [])

    expect(paid.goods).toMatchObject([
      { name: "Espresso", quantity: 1, amount: 6_500, discount: 0 },
      { name: "Croissant", quantity: 2, amount: 9_000, discount: 0 },
    ])
    expect(paidLinesAddUpTo(paid, 15_500)).toBe(true)
  })

  test("the rest after an added item paid that item alone", () => {
    const first = linesBillPaymentPaid([espresso, twoCroissants], [])
    const cake = frozen("Dort", 1, 8_000)

    const rest = linesBillPaymentPaid(
      [espresso, twoCroissants, cake],
      [documented(first)]
    )

    expect(rest.goods).toMatchObject([
      { name: "Dort", quantity: 1, amount: 8_000 },
    ])
    expect(paidLinesAddUpTo(rest, 8_000)).toBe(true)
  })

  test("a third croissant after two were documented is one croissant", () => {
    const first = linesBillPaymentPaid([twoCroissants], [])

    const rest = linesBillPaymentPaid(
      [frozen("Croissant", 3, 13_500)],
      [documented(first)]
    )

    expect(rest.goods).toMatchObject([
      { name: "Croissant", quantity: 1, amount: 4_500, discount: 0 },
    ])
    expect(paidLinesAddUpTo(rest, 4_500)).toBe(true)
  })

  test("the rest after money that has no document does not add up", () => {
    const paid = linesBillPaymentPaid([frozen("Menu", 1, 100_000)], [])

    expect(paidLinesAddUpTo(paid, 60_000)).toBe(false)
  })

  test("a second payment of a bill already documented paid nothing that is left", () => {
    const first = linesBillPaymentPaid([espresso, twoCroissants], [])

    const second = linesBillPaymentPaid(
      [espresso, twoCroissants],
      [documented(first)]
    )

    expect(second.goods).toEqual([])
    expect(paidLinesAddUpTo(second, 15_500)).toBe(false)
  })

  test("a discount added between two payments leaves lines that do not add up", () => {
    const first = linesBillPaymentPaid([espresso], [])
    const cake = frozen("Dort", 1, 8_000, { discountShare: -400 })
    const discountedEspresso = { ...espresso, discountShare: -325 }
    const discount = frozen("Sleva", 1, -725, { taxRateId: null })

    const rest = linesBillPaymentPaid(
      [discountedEspresso, cake, discount],
      [documented(first)]
    )

    expect(paidLinesAddUpTo(rest, 7_275)).toBe(false)
  })

  test("a discounted line keeps its share of the discount", () => {
    const paid = linesBillPaymentPaid(
      [
        frozen("Espresso", 2, 13_000, { discountShare: -1_300 }),
        frozen("Sleva", 1, -1_300, { taxRateId: null }),
      ],
      []
    )

    expect(paid.goods).toMatchObject([
      { name: "Espresso", quantity: 2, amount: 13_000, discount: -1_300 },
    ])
    expect(paidLinesAddUpTo(paid, 11_700)).toBe(true)
  })

  test("a tip line is kept apart from the goods and still counts towards what the payment paid", () => {
    const tip = frozen("Spropitné", 1, 2_000, { type: "tip", taxRateId: null })

    const paid = linesBillPaymentPaid([espresso, tip], [])

    expect(paid.goods).toHaveLength(1)
    expect(paid.tips).toMatchObject([{ quantity: 1, amount: 2_000 }])
    expect(paidLinesAddUpTo(paid, 8_500)).toBe(true)
  })

  test("a tip line an earlier document holds is not paid twice", () => {
    const tip = frozen("Spropitné", 1, 2_000, { type: "tip", taxRateId: null })
    const first = linesBillPaymentPaid([espresso, tip], [])

    const rest = linesBillPaymentPaid(
      [espresso, tip, frozen("Dort", 1, 8_000)],
      [documented(first)]
    )

    expect(rest.tips).toEqual([])
    expect(paidLinesAddUpTo(rest, 8_000)).toBe(true)
  })
})

describe("lineKeypadPaymentPaid", () => {
  test("is one line of goods and services at the rate the payment kept", () => {
    const paid = lineKeypadPaymentPaid({
      goods: 12_000,
      keypadTaxRateId: standard,
    })

    expect(paid.goods).toEqual([
      {
        itemId: null,
        catalogItemId: null,
        name: "Zboží a služby",
        unitAmount: 12_000,
        quantity: 1,
        amount: 12_000,
        discount: 0,
        taxRateId: standard,
      },
    ])
    expect(paidLinesAddUpTo(paid, 12_000)).toBe(true)
  })
})

describe("withGivenRates", () => {
  test("gives a line without a rate the rate staff gave and keeps the rate a line was sold at", () => {
    const delivery = frozen("Dovoz", 1, 9_000, { taxRateId: null })
    const paid = linesBillPaymentPaid([espresso, delivery], [])

    expect(
      withGivenRates(paid, [
        { itemId: espresso.itemId, taxRateId: reduced },
        { itemId: delivery.itemId, taxRateId: standard },
      ]).goods
    ).toMatchObject([
      { name: "Espresso", taxRateId: standard },
      { name: "Dovoz", taxRateId: standard },
    ])
  })

  test("gives a keypad sale without a rate the rate staff gave", () => {
    const paid = lineKeypadPaymentPaid({ goods: 5_000, keypadTaxRateId: null })

    expect(
      withGivenRates(paid, [{ itemId: null, taxRateId: reduced }]).goods
    ).toMatchObject([{ name: "Zboží a služby", taxRateId: reduced }])
    expect(withGivenRates(paid, []).goods).toMatchObject([{ taxRateId: null }])
  })
})
