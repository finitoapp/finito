import type {
  CorrectiveDocumentContent,
  SaleDocumentContent,
} from "./tax-document-types.ts"

export interface Holding {
  readonly ratePercentage: number | null
  readonly rateName: string | null
  readonly base: number
  readonly tax: number
  readonly total: number
}

const sum = (amounts: ReadonlyArray<number>): number =>
  amounts.reduce((total, amount) => total + amount, 0)

export const holdingsOf = (
  original: SaleDocumentContent,
  corrections: ReadonlyArray<Pick<CorrectiveDocumentContent, "recap" | "total">>
): ReadonlyArray<Holding> => {
  if (original.recap.length === 0) {
    const total =
      original.goodsTotal +
      sum(corrections.map((correction) => correction.total))
    return [
      { ratePercentage: null, rateName: null, base: total, tax: 0, total },
    ]
  }
  return original.recap.map((row) => {
    const corrected = corrections.flatMap((correction) =>
      correction.recap.filter(
        (correctedRow) => correctedRow.ratePercentage === row.ratePercentage
      )
    )
    return {
      ratePercentage: row.ratePercentage,
      rateName: row.rateName,
      base: row.base + sum(corrected.map((correctedRow) => correctedRow.base)),
      tax: row.tax + sum(corrected.map((correctedRow) => correctedRow.tax)),
      total:
        row.total + sum(corrected.map((correctedRow) => correctedRow.total)),
    }
  })
}
