import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import type { Money } from "@payky/core/modules/shared/money"
import type { createTranslate } from "./i18n/translate.ts"
import { unitLabel } from "./unit-labels.ts"

export const catalogItemPrice = (
  {
    unitAmount,
    currency,
    unit,
  }: Pick<CatalogItemRow, "unitAmount" | "currency" | "unit">,
  t: ReturnType<typeof createTranslate>,
  format: (money: Money) => string
): string => {
  if (unitAmount === null) return t("catalog.items.priceAtSale")
  const price = format({ value: unitAmount, currency })
  return unit === null ? price : `${price} / ${unitLabel(unit, t)}`
}
