import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import {
  asksForPrice,
  asksForQuantity,
  isDiscountPrice,
  quantityPerTap,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { priceOfQuantity } from "@payky/core/modules/shared/quantity"
import type { Integer, PositiveNumber } from "@payky/core/modules/shared/schema"
import { z } from "zod"
import { getDecimalSeparator } from "./amount-entry.ts"
import { createPriceCodec, priceErrorKey } from "./catalog-item-form-schema.ts"
import type { TranslationKey } from "./i18n/resources.ts"
import { quantityText, readQuantity } from "./quantity-entry.ts"

export interface SaleQuestion {
  readonly catalogItem: CatalogItemRow
  readonly asksPrice: boolean
  readonly asksQuantity: boolean
}

export interface SaleAnswerText {
  readonly price: string
  readonly quantity: string
}

export interface Sale {
  readonly quantity: PositiveNumber
  readonly typedUnitAmount: Integer | undefined
  readonly total: Integer
}

export const saleQuestion = (
  catalogItem: CatalogItemRow
): SaleQuestion | null => {
  const asksPrice = asksForPrice(catalogItem)
  const asksQuantity = asksForQuantity(catalogItem)
  return asksPrice || asksQuantity
    ? { catalogItem, asksPrice, asksQuantity }
    : null
}

export const quantityQuestion = (
  catalogItem: CatalogItemRow
): SaleQuestion => ({
  catalogItem,
  asksPrice: asksForPrice(catalogItem),
  asksQuantity: true,
})

const totalFitsSafeInteger = (unitAmount: number, quantity: number): boolean =>
  Number.isSafeInteger(Math.round(unitAmount * quantity))

const priceCodecOf = ({ currency, unitAmount }: CatalogItemRow) =>
  createPriceCodec({ currency, discount: isDiscountPrice(unitAmount) })

export const prefilledAnswer = (
  { catalogItem }: SaleQuestion,
  locale: string
): SaleAnswerText => ({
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
  { catalogItem, asksPrice, asksQuantity }: SaleQuestion,
  text: SaleAnswerText
): {
  readonly priceError: TranslationKey | null
  readonly quantityError: TranslationKey | null
  readonly sale: Sale | null
} => {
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
      typeof unitAmount !== "number" ||
      soldQuantity === null ||
      !totalFitsSafeInteger(unitAmount, soldQuantity)
        ? null
        : {
            quantity: soldQuantity,
            typedUnitAmount,
            total: priceOfQuantity(unitAmount, soldQuantity),
          },
  }
}
