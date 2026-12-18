import { roundMinorUnits } from "./money.ts"
import type { Integer } from "./schema.ts"

const THOUSANDTHS = 1_000

const toThousandths = (quantity: number): number =>
  Math.round(quantity * THOUSANDTHS)

export const roundQuantity = (quantity: number): number =>
  toThousandths(quantity) / THOUSANDTHS

export const quantityFitsUnit = (
  quantity: number,
  unit: string | null
): boolean =>
  unit === null
    ? Number.isInteger(quantity)
    : roundQuantity(quantity) === quantity

export const priceOfQuantity = (
  unitAmount: Integer,
  quantity: number
): Integer =>
  roundMinorUnits((unitAmount * toThousandths(quantity)) / THOUSANDTHS)
