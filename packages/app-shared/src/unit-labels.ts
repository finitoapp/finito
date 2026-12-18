import {
  type UnitCode,
  unitCodes,
} from "@payky/core/modules/catalog-item/catalog-item-types"
import { roundQuantity } from "@payky/core/modules/shared/quantity"
import type { TranslationKey } from "./i18n/resources.ts"
import type { createTranslate } from "./i18n/translate.ts"
import { NO_OPTION } from "./inline-edit-codecs.ts"
import { numberFormat } from "./number-format.ts"

type Translate = ReturnType<typeof createTranslate>

const unitLabelKeys = {
  GRM: "unit.GRM",
  KGM: "unit.KGM",
  TNE: "unit.TNE",
  MLT: "unit.MLT",
  LTR: "unit.LTR",
  MTR: "unit.MTR",
  MTK: "unit.MTK",
  MTQ: "unit.MTQ",
  HUR: "unit.HUR",
} satisfies Record<UnitCode, TranslationKey>

const isKnownUnit = (unit: string): unit is UnitCode =>
  unitCodes.some((code) => code === unit)

export const unitLabel = (unit: string | null, t: Translate): string => {
  if (unit === null) return t("unit.piece")
  return isKnownUnit(unit) ? t(unitLabelKeys[unit]) : unit
}

export const unitOptions = (
  current: string | null,
  t: Translate
): ReadonlyArray<{ readonly value: string; readonly label: string }> => [
  { value: NO_OPTION, label: unitLabel(null, t) },
  ...unitCodes.map((unit) => ({ value: unit, label: unitLabel(unit, t) })),
  ...(current === null || isKnownUnit(current)
    ? []
    : [{ value: current, label: current }]),
]

export interface QuantityInUnit {
  readonly unit: string | null
  readonly quantity: number
}

export const quantitiesPerUnit = (
  rows: ReadonlyArray<QuantityInUnit>
): ReadonlyArray<QuantityInUnit> =>
  [...Map.groupBy(rows, (row) => row.unit)].map(([unit, sold]) => ({
    unit,
    quantity: roundQuantity(sold.reduce((sum, row) => sum + row.quantity, 0)),
  }))

const number = (quantity: number, locale: string): string =>
  numberFormat(locale, { maximumFractionDigits: 3 }).format(quantity)

export const quantityWithUnit = (
  { quantity, unit }: QuantityInUnit,
  t: Translate,
  locale: string
): string => `${number(quantity, locale)} ${unitLabel(unit, t)}`

export const quantitiesWithUnits = (
  quantities: ReadonlyArray<QuantityInUnit>,
  t: Translate,
  locale: string
): string =>
  quantities
    .map((quantity) => quantityWithUnit(quantity, t, locale))
    .join(" · ")

export const lineQuantity = (
  line: QuantityInUnit,
  t: Translate,
  locale: string
): string =>
  line.unit === null
    ? number(line.quantity, locale)
    : quantityWithUnit(line, t, locale)

export const linesQuantity = (
  lines: ReadonlyArray<QuantityInUnit>,
  t: Translate,
  locale: string
): string =>
  quantitiesPerUnit(lines)
    .map((line) => lineQuantity(line, t, locale))
    .join(" · ")

export const nameWithQuantity = (
  line: QuantityInUnit & { readonly name: string },
  t: Translate,
  locale: string
): string =>
  `${lineQuantity(line, t, locale)}${line.unit === null ? " ×" : ""} ${line.name}`
