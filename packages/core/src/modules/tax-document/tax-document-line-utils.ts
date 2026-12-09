import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import type { ItemId, ItemLineType } from "../item/item-types.ts"
import { calculateRefundLineAmount } from "../refund/refund-utils.ts"
import {
  Integer,
  NonNegativeInteger,
  PositiveNumber,
} from "../shared/schema.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "../tax-rate/tax-rate-types.ts"
import { findActiveTaxRateByPercentage } from "../tax-rate/tax-rate-utils.ts"
import type {
  DocumentLine,
  DocumentTipLine,
  GivenLineRate,
  ItemChoice,
  NamedItem,
} from "./tax-document-types.ts"

export const keypadSaleLineName = "Zboží a služby"

const generalItems = [
  { key: "food", name: "Jídlo", rate: TaxRatePercentage(1200) },
  {
    key: "nonAlcoholicDrinks",
    name: "Nealkoholické nápoje",
    rate: TaxRatePercentage(1200),
  },
  {
    key: "alcoholicDrinks",
    name: "Alkoholické nápoje",
    rate: TaxRatePercentage(2100),
  },
] as const

export interface ChosenGeneralItem {
  readonly name: string
  readonly taxRateId: TaxRateId
}

export const offeredGeneralItems = (
  taxRates: ReadonlyArray<
    Pick<TaxRateRow, "id" | "rate" | "deactivatedAt" | "generalItemNames">
  >
) =>
  taxRates
    .toSorted((one, other) => one.rate - other.rate)
    .flatMap((taxRate) => {
      if (taxRate.deactivatedAt !== null) return []
      const typed = taxRate.generalItemNames
        ?.split(/,(?!\d)/)
        .map((name) => ({ key: undefined, name: name.trim() }))
        .filter((item) => item.name !== "")
      const items =
        typed ??
        generalItems.filter(
          (item) =>
            findActiveTaxRateByPercentage(taxRates, item.rate) === taxRate.id
        )
      return items.map(({ key, name }) => ({
        key,
        name,
        rate: taxRate.rate,
        taxRateId: taxRate.id,
      }))
    })

export interface FrozenLine {
  readonly itemId: ItemId
  readonly catalogItemId: CatalogItemId | null
  readonly type: ItemLineType
  readonly name: string
  readonly unitAmount: number
  readonly quantity: number
  readonly totalAmount: number
  readonly discountShare: number | null
  readonly taxRateId: TaxRateId | null
}

export interface PaidGoodsLine
  extends Omit<DocumentLine, "ratePercentage" | "rateName"> {
  readonly taxRateId: TaxRateId | null
}

export interface PaidLines {
  readonly goods: ReadonlyArray<PaidGoodsLine>
  readonly tips: ReadonlyArray<DocumentTipLine>
}

export interface LinesAnotherPaymentPaid {
  readonly lines: ReadonlyArray<
    Pick<DocumentLine, "itemId" | "quantity" | "amount" | "discount" | "partOf">
  >
  readonly tipLines: ReadonlyArray<DocumentTipLine>
}

const byItem = <Line extends { readonly itemId: string | null }>(
  lines: ReadonlyArray<Line>
): ReadonlyMap<string, ReadonlyArray<Line>> =>
  Map.groupBy(
    lines.filter((line) => line.itemId !== null),
    (line) => line.itemId ?? ""
  )

const total = (amounts: ReadonlyArray<number>): number =>
  amounts.reduce((sum, amount) => sum + amount, 0)

export const linesBillPaymentPaid = (
  frozenLines: ReadonlyArray<FrozenLine>,
  paidByOtherPayments: ReadonlyArray<LinesAnotherPaymentPaid>
): PaidLines => {
  const goodsPaidElsewhere = byItem(
    paidByOtherPayments.flatMap((paid) => paid.lines)
  )
  const tipsPaidElsewhere = byItem(
    paidByOtherPayments.flatMap((paid) => paid.tipLines)
  )

  const tips = frozenLines
    .filter((line) => line.type === "tip")
    .map((line) => {
      const paidElsewhere = tipsPaidElsewhere.get(line.itemId) ?? []
      return {
        itemId: line.itemId,
        quantity:
          line.quantity - total(paidElsewhere.map((tip) => tip.quantity)),
        amount:
          line.totalAmount - total(paidElsewhere.map((tip) => tip.amount)),
      }
    })
    .filter((tip) => tip.quantity > 0)

  const goods = frozenLines
    .filter((line) => line.type !== "tip" && line.totalAmount >= 0)
    .map((line): PaidGoodsLine => {
      const paidElsewhere = goodsPaidElsewhere.get(line.itemId) ?? []
      const amount =
        line.totalAmount - total(paidElsewhere.map((row) => row.amount))
      const discount =
        (line.discountShare ?? 0) -
        total(paidElsewhere.map((row) => row.discount))
      const paidLine = {
        itemId: line.itemId,
        catalogItemId: line.catalogItemId,
        name: line.name,
        unitAmount: line.unitAmount,
        taxRateId: line.taxRateId,
      }
      return paidElsewhere.some((row) => row.partOf !== undefined)
        ? {
            ...paidLine,
            quantity: line.quantity,
            amount: amount + discount,
            discount: 0,
            partOf: line.totalAmount + (line.discountShare ?? 0),
          }
        : {
            ...paidLine,
            quantity:
              line.quantity - total(paidElsewhere.map((row) => row.quantity)),
            amount,
            discount,
          }
    })
    .filter((line) =>
      line.partOf === undefined ? line.quantity > 0 : line.amount > 0
    )

  return { goods, tips }
}

export const lineKeypadPaymentPaid = (goods: number): PaidLines => ({
  goods: [
    {
      itemId: null,
      catalogItemId: null,
      name: keypadSaleLineName,
      unitAmount: goods,
      quantity: 1,
      amount: goods,
      discount: 0,
      taxRateId: null,
    },
  ],
  tips: [],
})

export const withGivenRates = (
  lines: PaidLines,
  lineRates: ReadonlyArray<GivenLineRate>
): PaidLines => {
  const givenRates = new Map<string | null, TaxRateId>(
    lineRates.map((given) => [given.itemId, given.taxRateId])
  )
  return {
    ...lines,
    goods: lines.goods.map((line) => ({
      ...line,
      taxRateId: line.taxRateId ?? givenRates.get(line.itemId) ?? null,
    })),
  }
}

export const netOfGoods = (lines: PaidLines["goods"]): number =>
  total(lines.map((line) => line.amount + line.discount))

export const totalOfTipLines = (tips: PaidLines["tips"]): number =>
  total(tips.map((tip) => tip.amount))

export const paidLinesAddUpTo = (
  lines: PaidLines,
  paymentGoods: number
): boolean =>
  lines.goods.every((line) => line.amount + line.discount >= 0) &&
  netOfGoods(lines.goods) + totalOfTipLines(lines.tips) === paymentGoods

export interface PaymentLines {
  readonly whole: PaidLines
  readonly left: PaidLines
}

export interface ItemNaming {
  readonly goods: number
  readonly whole: PaidLines["goods"]
  readonly left: PaidLines["goods"]
}

const netOf = (line: PaidGoodsLine): number => line.amount + line.discount

export const itemNaming = (
  goods: number,
  lines: PaymentLines | null
): ItemNaming | null => {
  if (lines === null || goods <= 0) return null
  const left = lines.left.goods.filter((line) => netOf(line) > 0)
  return total(left.map(netOf)) < goods
    ? null
    : { goods, whole: lines.whole.goods, left }
}

export const namedLines = (
  whole: PaidLines["goods"],
  named: ReadonlyArray<NamedItem>
): PaidLines => ({
  goods: named.flatMap((item) => {
    const line = whole.find((listed) => listed.itemId === item.itemId)
    if (line === undefined) return []
    return item.by === "pieces"
      ? [
          {
            ...line,
            quantity: item.quantity,
            amount: item.amount,
            discount: item.discount,
          },
        ]
      : [{ ...line, amount: item.amount, discount: 0, partOf: netOf(line) }]
  }),
  tips: [],
})

const piecesOf = (
  whole: PaidGoodsLine,
  left: PaidGoodsLine,
  quantity: number
): { readonly amount: number; readonly discount: number } => {
  const shareOf = (discountShare: number | null, remainingAmount: number) =>
    calculateRefundLineAmount(
      {
        line: {
          quantity: PositiveNumber(whole.quantity),
          totalAmount: Integer(whole.amount),
          discountShare: discountShare === null ? null : Integer(discountShare),
        },
        remainingQuantity: left.quantity,
        remainingAmount: NonNegativeInteger(Math.max(0, remainingAmount)),
      },
      quantity
    )
  const amount = shareOf(null, left.amount)
  return {
    amount,
    discount: shareOf(whole.discount, netOf(left)) - amount,
  }
}

export const netOfNamedItems = (named: ReadonlyArray<NamedItem>): number =>
  total(
    named.map((item) =>
      item.by === "pieces" ? item.amount + item.discount : item.amount
    )
  )

const takesNoMoreThanLeft = (left: PaidGoodsLine, item: NamedItem): boolean =>
  netOfNamedItems([item]) <= netOf(left) &&
  (item.by === "amount" ||
    (left.partOf === undefined && item.quantity <= left.quantity))

export const choicesAreWellFormed = (
  choices: ReadonlyArray<ItemChoice>
): boolean =>
  new Set(choices.map((choice) => choice.itemId)).size === choices.length &&
  choices.every((choice) => {
    const taken = choice.by === "pieces" ? choice.quantity : choice.amount
    return Number.isInteger(taken) && taken > 0
  })

export const nameChoice = (
  naming: ItemNaming,
  choice: ItemChoice
): NamedItem | null => {
  const whole = naming.whole.find((line) => line.itemId === choice.itemId)
  const left = naming.left.find((line) => line.itemId === choice.itemId)
  if (whole === undefined || left === undefined) return null
  const named: NamedItem =
    choice.by === "amount"
      ? choice
      : { ...choice, ...piecesOf(whole, left, choice.quantity) }
  return takesNoMoreThanLeft(left, named) ? named : null
}

export const namedItemsFit = (
  naming: ItemNaming,
  named: ReadonlyArray<NamedItem>
): boolean =>
  [...Map.groupBy(named, (item) => item.itemId)].every(([itemId, items]) => {
    const left = naming.left.find((line) => line.itemId === itemId)
    const [item] = items
    return (
      left !== undefined &&
      item !== undefined &&
      items.length === 1 &&
      takesNoMoreThanLeft(left, item)
    )
  })
