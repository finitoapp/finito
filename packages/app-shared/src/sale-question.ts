import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import {
  asksForName,
  asksForPrice,
  asksForQuantity,
  isDiscountPrice,
  quantityPerTap,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { priceOfQuantity } from "@payky/core/modules/shared/quantity"
import {
  type Integer,
  type NonEmptyString255,
  NonEmptyString255Schema,
  type PositiveNumber,
} from "@payky/core/modules/shared/schema"
import { z } from "zod"
import { getDecimalSeparator } from "./amount-entry.ts"
import { createPriceCodec, priceErrorKey } from "./catalog-item-form-schema.ts"
import type { TranslationKey } from "./i18n/resources.ts"
import { quantityText, readQuantity } from "./quantity-entry.ts"

export interface SaleQuestion {
  readonly catalogItem: CatalogItemRow
  readonly asksName: boolean
  readonly asksPrice: boolean
  readonly asksQuantity: boolean
}

export interface SaleAnswerText {
  readonly name: string
  readonly price: string
  readonly quantity: string
}

export interface Sale {
  readonly quantity: PositiveNumber
  readonly typedName: NonEmptyString255 | undefined
  readonly typedUnitAmount: Integer | undefined
  readonly total: Integer
}

export const saleQuestion = (
  catalogItem: CatalogItemRow
): SaleQuestion | null => {
  const asksName = asksForName(catalogItem)
  const asksPrice = asksForPrice(catalogItem)
  const asksQuantity = asksForQuantity(catalogItem)
  return asksName || asksPrice || asksQuantity
    ? { catalogItem, asksName, asksPrice, asksQuantity }
    : null
}

export const quantityQuestion = (
  catalogItem: CatalogItemRow
): SaleQuestion => ({
  catalogItem,
  asksName: asksForName(catalogItem),
  asksPrice: asksForPrice(catalogItem),
  asksQuantity: true,
})

export const saleDescriptionKey = ({
  asksName,
  asksPrice,
}: SaleQuestion): TranslationKey => {
  if (asksName) return "bill.sale.name.description"
  if (asksPrice) return "bill.sale.price.description"
  return "bill.brick.quantity.description"
}

const totalFitsSafeInteger = (unitAmount: number, quantity: number): boolean =>
  Number.isSafeInteger(Math.round(unitAmount * quantity))

const priceCodecOf = ({ currency, unitAmount }: CatalogItemRow) =>
  createPriceCodec({ currency, discount: isDiscountPrice(unitAmount) })

export const prefilledAnswer = (
  { catalogItem }: SaleQuestion,
  locale: string
): SaleAnswerText => ({
  name: `${catalogItem.name} `,
  price:
    catalogItem.unitAmount === null
      ? ""
      : z
          .encode(priceCodecOf(catalogItem), catalogItem.unitAmount)
          .replace(".", getDecimalSeparator(locale)),
  quantity:
    catalogItem.unitQuantity === null
      ? ""
      : quantityText(quantityPerTap(catalogItem), locale),
})

export const readAnswer = (
  { catalogItem, asksName, asksPrice, asksQuantity }: SaleQuestion,
  text: SaleAnswerText
): {
  readonly priceError: TranslationKey | null
  readonly quantityError: TranslationKey | null
  readonly sale: Sale | null
} => {
  const typedName = asksName
    ? NonEmptyString255Schema.safeParse(text.name).data
    : undefined
  const typedUnitAmount = asksPrice
    ? z.safeDecode(priceCodecOf(catalogItem), text.price).data
    : undefined
  const unitAmount = asksPrice ? typedUnitAmount : catalogItem.unitAmount
  const typedQuantity = readQuantity(text.quantity, catalogItem.unit)
  const soldQuantity = asksQuantity
    ? typedQuantity.quantity
    : quantityPerTap(catalogItem)

  return {
    priceError:
      asksPrice && typedUnitAmount === undefined && text.price.trim() !== ""
        ? priceErrorKey(isDiscountPrice(catalogItem.unitAmount))
        : null,
    quantityError: asksQuantity ? typedQuantity.error : null,
    sale:
      (asksName && typedName === undefined) ||
      typeof unitAmount !== "number" ||
      soldQuantity === null ||
      !totalFitsSafeInteger(unitAmount, soldQuantity)
        ? null
        : {
            quantity: soldQuantity,
            typedName,
            typedUnitAmount,
            total: priceOfQuantity(unitAmount, soldQuantity),
          },
  }
}
