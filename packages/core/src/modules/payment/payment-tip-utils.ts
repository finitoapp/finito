import { currencyFractionDigits } from "../shared/money.ts"
import {
  type FiatCurrency,
  NonNegativeInteger,
  type NonNegativeInteger as NonNegativeIntegerValue,
} from "../shared/schema.ts"

export const calculatePercentageTipAmount = ({
  amount,
  percentage,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly percentage: number
}): NonNegativeIntegerValue =>
  NonNegativeInteger(Math.round((amount * percentage) / 100))

/**
 * What share of the order a tip is, in percent, unrounded: the tip step
 * shows it under a fixed tip. An order of zero has no share to show.
 */
export const calculateTipPercentage = ({
  amount,
  tipAmount,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly tipAmount: NonNegativeIntegerValue
}): number | null => (amount === 0 ? null : (tipAmount / amount) * 100)

export const calculatePaymentAmounts = ({
  amount,
  tipAmount,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly tipAmount: NonNegativeIntegerValue
}): {
  readonly amount: NonNegativeIntegerValue
  readonly tipAmount: NonNegativeIntegerValue
} => ({
  amount: NonNegativeInteger(amount + tipAmount),
  tipAmount,
})

/**
 * The part of a payment's total that is not the tip.
 *
 * `payment.amount` is the whole sum the customer pays, tip included (see
 * {@link calculatePaymentAmounts}). A payment terminal that takes the tip as
 * its own field adds it to the amount it is given — Switchio Pay's ECR
 * request pairs a base `amount` with an optional `tipAmount` and reports
 * `amount + tipAmount` back in its result — so handing it the stored total
 * would charge the tip twice.
 */
export const calculatePaymentBaseAmount = ({
  amount,
  tipAmount,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly tipAmount: NonNegativeIntegerValue
}): NonNegativeIntegerValue =>
  NonNegativeInteger(Math.max(0, amount - tipAmount))

/** The step after `step` on the 1, 5, 10, 50, ... ladder. */
const coarserStep = (step: number, unit: number): number =>
  String(step / unit).startsWith("1") ? step * 5 : step * 2

const maxRoundedTotals = 4

/**
 * Totals the staff can tap instead of typing the one the customer says
 * (payment/0036), above the order in minor units: first in a step about a
 * tenth of the order on the 1, 5, 10, 50, ... ladder of whole currency
 * units, then, from the first total that is a multiple of the next step,
 * in that one: 180 gives 190, 200, 250. At most four, none more than
 * half again the order.
 */
export const suggestRoundedTotals = ({
  amount,
  currency,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly currency: FiatCurrency
}): ReadonlyArray<NonNegativeIntegerValue> => {
  const unit = 10 ** currencyFractionDigits[currency]
  let step = unit
  while (coarserStep(step, unit) <= amount / 10) step = coarserStep(step, unit)
  let coarser = coarserStep(step, unit)

  const totals: NonNegativeIntegerValue[] = []
  let total: number = amount
  while (amount > 0 && totals.length < maxRoundedTotals) {
    total = (Math.floor(total / step) + 1) * step
    if (total > amount * 1.5) break
    totals.push(NonNegativeInteger(total))
    if (total % coarser === 0) {
      step = coarser
      coarser = coarserStep(coarser, unit)
    }
  }
  return totals
}

/**
 * Whether a tip the staff typed is more than `percent` of the order and is
 * confirmed before it is charged (payment/0036); a `percent` of `0` never
 * asks.
 */
export const isTipAboveConfirmLimit = ({
  amount,
  tipAmount,
  percent,
}: {
  readonly amount: NonNegativeIntegerValue
  readonly tipAmount: NonNegativeIntegerValue
  readonly percent: number
}): boolean => percent > 0 && tipAmount * 100 > amount * percent
