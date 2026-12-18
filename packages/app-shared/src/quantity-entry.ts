import { quantityFitsUnit } from "@payky/core/modules/shared/quantity"
import { PositiveNumber } from "@payky/core/modules/shared/schema"
import type { TranslationKey } from "./i18n/resources.ts"
import { numberFormat } from "./number-format.ts"

export interface QuantityEntry {
  readonly quantity: PositiveNumber | null
  readonly error: TranslationKey | null
}

const noQuantity: QuantityEntry = { quantity: null, error: null }

const wholeText = /^\d*$/u
const decimalText = /^\d*[.,]?\d*$/u

export const isQuantityText = (text: string, unit: string | null): boolean =>
  (unit === null ? wholeText : decimalText).test(text)

export const readQuantity = (
  text: string,
  unit: string | null
): QuantityEntry => {
  const typed = text.trim()
  if (!decimalText.test(typed)) return noQuantity
  const quantity = Number(typed.replace(",", "."))
  if (!(quantity > 0)) return noQuantity
  return quantityFitsUnit(quantity, unit)
    ? { quantity: PositiveNumber(quantity), error: null }
    : {
        quantity: null,
        error:
          unit === null ? "quantity.error.whole" : "quantity.error.decimals",
      }
}

export const quantityText = (quantity: number, locale: string): string =>
  quantity === 0
    ? ""
    : numberFormat(locale, {
        maximumFractionDigits: 3,
        useGrouping: false,
      }).format(quantity)
