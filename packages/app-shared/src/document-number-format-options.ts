import { taxDocumentNumberSeries } from "@payky/core/modules/tax-document/tax-document"
import type {
  DocumentReset,
  TaxDocumentNumberFormat,
} from "@payky/core/modules/tax-document/tax-document-number-utils"
import { z } from "zod"
import type { TranslationKey } from "./i18n/resources.ts"

export interface ToggleOption<Value extends string> {
  readonly value: Value
  readonly label: TranslationKey
  readonly description: TranslationKey
}

export const yearFormatOptions: ReadonlyArray<
  ToggleOption<TaxDocumentNumberFormat["yearFormat"]>
> = [
  {
    value: "default",
    label: "settings.documentNumbering.year.default.title",
    description: "settings.documentNumbering.year.default.description",
  },
  {
    value: "short",
    label: "settings.documentNumbering.year.short.title",
    description: "settings.documentNumbering.year.short.description",
  },
]

export const resetOptions: ReadonlyArray<ToggleOption<DocumentReset>> = [
  {
    value: "yearly",
    label: "settings.documentNumbering.reset.yearly",
    description: "settings.documentNumbering.reset.yearlyDescription",
  },
  {
    value: "monthly",
    label: "settings.documentNumbering.reset.monthly",
    description: "settings.documentNumbering.reset.monthlyDescription",
  },
  {
    value: "daily",
    label: "settings.documentNumbering.reset.daily",
    description: "settings.documentNumbering.reset.dailyDescription",
  },
]

/**
 * The serial's digits as typed: digits only, within the series row's
 * bounds (tax-document/0026 caps them at 12).
 */
export const documentNumberDigitsCodec = z.codec(
  z.string(),
  taxDocumentNumberSeries.serialNumberDigits.unwrap(),
  {
    decode: (text) =>
      /^\d+$/u.test(text.trim()) ? Number(text.trim()) : Number.NaN,
    encode: String,
  }
)
