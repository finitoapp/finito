import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import type { ItemId, ItemLineType } from "../item/item-types.ts"
import type { TaxRateId } from "../tax-rate/tax-rate-types.ts"
import type {
  DocumentLine,
  DocumentTipLine,
  GivenLineRate,
  SaleDocumentContent,
} from "./tax-document-types.ts"

export const keypadSaleLineName = "Zboží a služby"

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

type DocumentedLines = Pick<SaleDocumentContent, "lines" | "tipLines">

const documentedByItem = <Line extends { readonly itemId: string | null }>(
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
  otherDocumentsOfBill: ReadonlyArray<DocumentedLines>
): PaidLines => {
  const documentedGoods = documentedByItem(
    otherDocumentsOfBill.flatMap((document) => document.lines)
  )
  const documentedTips = documentedByItem(
    otherDocumentsOfBill.flatMap((document) => document.tipLines)
  )

  const tips = frozenLines
    .filter((line) => line.type === "tip")
    .map((line) => {
      const documented = documentedTips.get(line.itemId) ?? []
      return {
        itemId: line.itemId,
        quantity: line.quantity - total(documented.map((tip) => tip.quantity)),
        amount: line.totalAmount - total(documented.map((tip) => tip.amount)),
      }
    })
    .filter((tip) => tip.quantity > 0)

  const goods = frozenLines
    .filter((line) => line.type !== "tip" && line.totalAmount >= 0)
    .map((line) => {
      const documented = documentedGoods.get(line.itemId) ?? []
      return {
        itemId: line.itemId,
        catalogItemId: line.catalogItemId,
        name: line.name,
        unitAmount: line.unitAmount,
        quantity: line.quantity - total(documented.map((row) => row.quantity)),
        amount: line.totalAmount - total(documented.map((row) => row.amount)),
        discount:
          (line.discountShare ?? 0) -
          total(documented.map((row) => row.discount)),
        taxRateId: line.taxRateId,
      }
    })
    .filter((line) => line.quantity > 0)

  return { goods, tips }
}

export const lineKeypadPaymentPaid = (payment: {
  readonly goods: number
  readonly keypadTaxRateId: TaxRateId | null
}): PaidLines => ({
  goods: [
    {
      itemId: null,
      catalogItemId: null,
      name: keypadSaleLineName,
      unitAmount: payment.goods,
      quantity: 1,
      amount: payment.goods,
      discount: 0,
      taxRateId: payment.keypadTaxRateId,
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
