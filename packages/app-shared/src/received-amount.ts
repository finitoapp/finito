import {
  deriveReceivedTipAmount,
  roundCashAmount,
} from "@payky/core/modules/payment/payment-cash-utils"
import { calculateTransferTipAmount } from "@payky/core/modules/payment/payment-tip-utils"
import {
  currencyFractionDigits,
  decimalAmountToMinorUnits,
} from "@payky/core/modules/shared/money"
import {
  type FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import type { TranslationKey } from "./i18n/resources.ts"

export type ReceivedMoneyMethod = "cash" | "transfer"

export const receivedMoneyKeys = {
  cash: {
    received: "paymentWait.cashPaid.action",
    receivedMore: "paymentWait.cashReceived.action",
    amount: "paymentWait.cashReceived.amount",
    amountHint: "paymentWait.cashReceived.hint",
    confirm: "paymentWait.cashReceived.confirm",
  },
  transfer: {
    received: "paymentWait.ibanPaid.action",
    receivedMore: "paymentWait.ibanReceived.action",
    amount: "paymentWait.ibanReceived.amount",
    amountHint: null,
    confirm: "paymentWait.ibanReceived.confirm",
  },
} as const satisfies Record<
  ReceivedMoneyMethod,
  Record<"received" | "receivedMore" | "amount" | "confirm", TranslationKey> & {
    readonly amountHint: TranslationKey | null
  }
>

export const leastReceivedAmount = ({
  method,
  amount,
  currency,
}: {
  readonly method: ReceivedMoneyMethod
  readonly amount: NonNegativeInteger
  readonly currency: FiatCurrency
}): NonNegativeInteger =>
  method === "cash" ? roundCashAmount({ amount, currency }) : amount

const withoutPartOfCrown = (amount: number, currency: FiatCurrency): number =>
  currency === "CZK"
    ? amount - (amount % 10 ** currencyFractionDigits.CZK)
    : amount

export const readReceivedAmount = ({
  method,
  amount,
  tipAmount,
  currency,
  text,
}: {
  readonly method: ReceivedMoneyMethod
  readonly amount: NonNegativeInteger
  readonly tipAmount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly text: string
}): {
  readonly leastAmount: NonNegativeInteger
  readonly receivedAmount: NonNegativeInteger | null
  readonly receivedTipAmount: NonNegativeInteger
} => {
  const isCash = method === "cash"
  const leastAmount = leastReceivedAmount({ method, amount, currency })

  const typedAmount = decimalAmountToMinorUnits({ currency, value: text }) ?? 0
  const usableAmount = isCash
    ? withoutPartOfCrown(typedAmount, currency)
    : typedAmount
  const receivedAmount =
    typedAmount === 0 || usableAmount < leastAmount
      ? null
      : NonNegativeInteger(usableAmount)

  const recordedAmount = receivedAmount ?? leastAmount
  return {
    leastAmount,
    receivedAmount,
    receivedTipAmount: isCash
      ? deriveReceivedTipAmount({
          amount,
          tipAmount,
          cashReceivedAmount: recordedAmount,
          currency,
        })
      : calculateTransferTipAmount({
          amount,
          tipAmount,
          receivedAmount: recordedAmount,
        }),
  }
}
