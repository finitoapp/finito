import { err, ok, type Result } from "@evolu/common"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import type { ItemId, ItemLineType } from "../item/item-types.ts"
import { calculateRefundLineAmount } from "../refund/refund-utils.ts"
import { quantityFitsUnit, roundQuantity } from "../shared/quantity.ts"
import {
  Integer,
  NonEmptyString255,
  NonNegativeInteger,
  type PositiveInteger,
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

export type GeneralItemKey = (typeof generalItems)[number]["key"]

export interface ChosenGeneralItem {
  readonly name: string
  readonly taxRateId: TaxRateId
}

/** A keypad sale's line of a built-in tile or general item, and its amount. */
export interface BuiltInKeypadLine extends ChosenGeneralItem {
  readonly kind: "builtIn"
  readonly amount: PositiveInteger
}

/**
 * One line of a keypad sale (payment/0041): a built-in tile or a catalog
 * item on the keypad, and what it sold for.
 */
export type KeypadLine =
  | BuiltInKeypadLine
  | {
      readonly kind: "catalogItem"
      readonly catalogItemId: CatalogItemId
      readonly amount: PositiveInteger
    }

type GeneralItemsRate = Pick<
  TaxRateRow,
  "id" | "rate" | "deactivatedAt" | "generalItemNames"
>

/** A comma before a digit belongs to the name, as in "Limonáda 0,5 l". */
const generalItemNameSeparator = /,(?!\d)/

/** The active rates, lowest first, each with what it sells (payment/0040). */
const activeRatesWithGeneralItems = (
  taxRates: ReadonlyArray<GeneralItemsRate>
) =>
  taxRates
    .filter((taxRate) => taxRate.deactivatedAt === null)
    .toSorted((one, other) => one.rate - other.rate)
    .map((taxRate) => ({
      taxRate,
      items:
        taxRate.generalItemNames === null
          ? generalItems.filter(
              (item) =>
                findActiveTaxRateByPercentage(taxRates, item.rate) ===
                taxRate.id
            )
          : taxRate.generalItemNames
              .split(generalItemNameSeparator)
              .map((name) => ({ key: undefined, name: name.trim() }))
              .filter((item) => item.name !== ""),
    }))

export const offeredGeneralItems = (
  taxRates: ReadonlyArray<GeneralItemsRate>
) =>
  activeRatesWithGeneralItems(taxRates).flatMap(({ taxRate, items }) =>
    items.map(({ key, name }) => ({
      key,
      name,
      rate: taxRate.rate,
      taxRateId: taxRate.id,
    }))
  )

export interface EditableGeneralItems {
  readonly taxRateId: TaxRateId
  readonly rate: TaxRatePercentage
  readonly names: ReadonlyArray<string>
  /** The rate was never set, so it sells its defaults, in Czech. */
  readonly isDefault: boolean
}

/** What each active rate sells, lowest rate first, for its settings. */
export const editableGeneralItems = (
  taxRates: ReadonlyArray<GeneralItemsRate>
): ReadonlyArray<EditableGeneralItems> =>
  activeRatesWithGeneralItems(taxRates).map(({ taxRate, items }) => ({
    taxRateId: taxRate.id,
    rate: taxRate.rate,
    names: items.map((item) => item.name),
    isDefault: taxRate.generalItemNames === null,
  }))

export interface GeneralItemNamesError {
  readonly type: "comma" | "empty" | "duplicate" | "tooLong"
}

/**
 * Joins a rate's general item names into the text the rate keeps, refusing
 * names that would not read back as typed.
 */
export const joinGeneralItemNames = (
  names: ReadonlyArray<string>
): Result<NonEmptyString255 | "", GeneralItemNamesError> => {
  const trimmed = names.map((name) => name.trim())
  if (trimmed.some((name) => name === "")) return err({ type: "empty" })
  if (trimmed.some((name) => generalItemNameSeparator.test(name)))
    return err({ type: "comma" })
  if (
    new Set(trimmed.map((name) => name.toLocaleLowerCase())).size !==
    trimmed.length
  )
    return err({ type: "duplicate" })
  const joined = trimmed.join(", ")
  if (joined.length > 255) return err({ type: "tooLong" })
  return ok(joined === "" ? "" : NonEmptyString255(joined))
}

export interface FrozenLine {
  readonly itemId: ItemId
  readonly catalogItemId: CatalogItemId | null
  readonly type: ItemLineType
  readonly name: string
  readonly unit: string | null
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
        quantity: roundQuantity(
          line.quantity - total(paidElsewhere.map((tip) => tip.quantity))
        ),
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
        ...(line.unit === null ? {} : { unit: line.unit }),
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
            quantity: roundQuantity(
              line.quantity - total(paidElsewhere.map((row) => row.quantity))
            ),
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
  { whole }: ItemNaming,
  choices: ReadonlyArray<ItemChoice>
): boolean =>
  new Set(choices.map((choice) => choice.itemId)).size === choices.length &&
  choices.every((choice) => {
    if (choice.by === "amount") {
      return Number.isInteger(choice.amount) && choice.amount > 0
    }
    const line = whole.find((sold) => sold.itemId === choice.itemId)
    return (
      choice.quantity > 0 &&
      quantityFitsUnit(choice.quantity, line?.unit ?? null)
    )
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
