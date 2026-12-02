import { describe, expect, test } from "vitest"

import { NonNegativeInteger } from "../shared/schema.ts"
import {
  calculatePaymentAmounts,
  calculatePaymentBaseAmount,
  calculatePercentageTipAmount,
  calculateTipPercentage,
  isTipAboveConfirmLimit,
  suggestRoundedTotals,
} from "./payment-tip-utils.ts"

describe("calculatePercentageTipAmount", () => {
  test("rounds percentage tips to the nearest minor unit", () => {
    expect(
      calculatePercentageTipAmount({
        amount: NonNegativeInteger(500),
        percentage: 5,
      })
    ).toBe(25)
    expect(
      calculatePercentageTipAmount({
        amount: NonNegativeInteger(10),
        percentage: 5,
      })
    ).toBe(1)
  })
})

describe("calculatePaymentAmounts", () => {
  test("keeps the tip separately while adding it to the payment total", () => {
    expect(
      calculatePaymentAmounts({
        amount: NonNegativeInteger(500),
        tipAmount: NonNegativeInteger(25),
      })
    ).toEqual({
      amount: 525,
      tipAmount: 25,
    })
  })

  test("supports an explicit no-tip selection", () => {
    expect(
      calculatePaymentAmounts({
        amount: NonNegativeInteger(500),
        tipAmount: NonNegativeInteger(0),
      })
    ).toEqual({
      amount: 500,
      tipAmount: 0,
    })
  })
})

describe("calculatePaymentBaseAmount", () => {
  test("takes the tip back out of a payment total", () => {
    expect(
      calculatePaymentBaseAmount({
        amount: NonNegativeInteger(525),
        tipAmount: NonNegativeInteger(25),
      })
    ).toBe(500)
  })

  test("round-trips a tipped total back to the amount it was built from", () => {
    const amount = NonNegativeInteger(12_900)
    const tipAmount = NonNegativeInteger(1_000)

    expect(
      calculatePaymentBaseAmount(calculatePaymentAmounts({ amount, tipAmount }))
    ).toBe(amount)
  })

  test("never goes negative, however inconsistent the stored pair is", () => {
    expect(
      calculatePaymentBaseAmount({
        amount: NonNegativeInteger(100),
        tipAmount: NonNegativeInteger(500),
      })
    ).toBe(0)
  })
})

describe("calculateTipPercentage", () => {
  test("is the tip's share of the order, unrounded", () => {
    expect(
      calculateTipPercentage({
        amount: NonNegativeInteger(20000),
        tipAmount: NonNegativeInteger(2000),
      })
    ).toBe(10)
    expect(
      calculateTipPercentage({
        amount: NonNegativeInteger(24500),
        tipAmount: NonNegativeInteger(2000),
      })
    ).toBeCloseTo(8.163, 3)
  })

  test("has nothing to show for an order of zero", () => {
    expect(
      calculateTipPercentage({
        amount: NonNegativeInteger(0),
        tipAmount: NonNegativeInteger(2000),
      })
    ).toBeNull()
  })
})

describe("suggestRoundedTotals", () => {
  test.each([
    { amount: 18000, totals: [19000, 20000, 25000] },
    { amount: 18050, totals: [19000, 20000, 25000] },
    { amount: 42000, totals: [43000, 44000, 45000, 50000] },
    { amount: 9500, totals: [10000, 11000, 12000, 13000] },
    { amount: 123400, totals: [130000, 140000, 150000] },
    { amount: 500, totals: [600, 700] },
    { amount: 0, totals: [] },
  ])("offers $totals above an order of $amount", ({ amount, totals }) => {
    expect(
      suggestRoundedTotals({
        amount: NonNegativeInteger(amount),
        currency: "CZK",
      })
    ).toEqual(totals)
  })
})

describe("isTipAboveConfirmLimit", () => {
  test.each([
    { tipAmount: 5400, percent: 30, above: false },
    { tipAmount: 5401, percent: 30, above: true },
    { tipAmount: 182000, percent: 50, above: true },
    { tipAmount: 182000, percent: 0, above: false },
  ])(
    "asks about a tip of $tipAmount on 18000 above $percent %: $above",
    ({ tipAmount, percent, above }) => {
      expect(
        isTipAboveConfirmLimit({
          amount: NonNegativeInteger(18000),
          tipAmount: NonNegativeInteger(tipAmount),
          percent,
        })
      ).toBe(above)
    }
  )
})
