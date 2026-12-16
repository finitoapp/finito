import { PositiveInteger } from "@payky/core/modules/shared/schema"
import type {
  ChosenGeneralItem,
  KeypadLine,
} from "@payky/core/modules/tax-document/tax-document-line-utils"
import type { TaxRateRow } from "@payky/core/modules/tax-rate/tax-rate"
import type {
  TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"

const isLineOf = (line: KeypadLine, item: ChosenGeneralItem) =>
  line.name === item.name && line.taxRateId === item.taxRateId

/**
 * Adds `amount` to the line of `item`, or a new line for it: one line per
 * general item, as `createPayment` requires.
 */
export const addKeypadSaleLine = (
  lines: ReadonlyArray<KeypadLine>,
  item: ChosenGeneralItem,
  amount: PositiveInteger
): ReadonlyArray<KeypadLine> =>
  lines.some((line) => isLineOf(line, item))
    ? lines.map((line) =>
        isLineOf(line, item)
          ? { ...line, amount: PositiveInteger(line.amount + amount) }
          : line
      )
    : [...lines, { name: item.name, taxRateId: item.taxRateId, amount }]

export const removeKeypadSaleLine = (
  lines: ReadonlyArray<KeypadLine>,
  item: ChosenGeneralItem
): ReadonlyArray<KeypadLine> => lines.filter((line) => !isLineOf(line, item))

export const keypadSaleLinesTotal = (lines: ReadonlyArray<KeypadLine>) =>
  lines.reduce((sum, line) => sum + line.amount, 0)

/**
 * What the lines sold at each rate, lowest rate first: the sheet's "of
 * which at VAT …" rows. A line whose rate `taxRates` no longer has counts
 * nowhere.
 */
export const totalsPerRate = (
  lines: ReadonlyArray<KeypadLine>,
  taxRates: ReadonlyArray<Pick<TaxRateRow, "id" | "rate">>
): ReadonlyArray<{
  readonly taxRateId: TaxRateId
  readonly rate: TaxRatePercentage
  readonly amount: number
}> =>
  taxRates
    .map((taxRate) => ({
      taxRateId: taxRate.id,
      rate: taxRate.rate,
      amount: keypadSaleLinesTotal(
        lines.filter((line) => line.taxRateId === taxRate.id)
      ),
    }))
    .filter((total) => total.amount > 0)
    .toSorted((one, other) => one.rate - other.rate)
