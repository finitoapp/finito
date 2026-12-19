import { sum } from "../shared/money.ts"
import type { Currency } from "../shared/schema.ts"
import {
  type DocumentMethod,
  type DocumentSummaryFacts,
  type RateMap,
  type RateSums,
  summaryRateColumns,
} from "./accounting-export-csv.ts"

/** What a part of a day adds up to, by `DocumentSummaryFacts`' own amounts. */
export interface DaySums {
  readonly rates: RateMap
  readonly tip: number
  readonly rounding: number
  readonly overpayment: number
  readonly total: number
}

/**
 * A day of supply of the documents summary in one currency (closing/0020):
 * the rows `doklady-souhrn-….csv` writes for it, split as the accountant
 * books them. A day with documents in two currencies is two, as the CSV's
 * `Měna` keeps them apart.
 */
export interface DocumentDaySummary {
  /** The day of supply, `yyyy-MM-dd`. */
  readonly day: string
  /**
   * Before the period's first day: a document issued in the period that
   * corrects or takes back a supply of an earlier one.
   */
  readonly earlier: boolean
  readonly currency: Currency
  /**
   * The till's takings, booked as one document of the day: every row but
   * the documents naming a buyer, a receipt taken back included.
   */
  readonly takings: ReadonlyArray<DocumentSummaryFacts>
  readonly takingsSums: DaySums
  readonly takingsCount: number
  /** The documents naming a buyer, booked among the issued invoices (closing/0017). */
  readonly invoices: ReadonlyArray<DocumentSummaryFacts>
  readonly invoiceCount: number
  /**
   * All the day's money by way of payment, the invoices' too, in the order
   * the rows name them, adding up to the day's `Celkem`; a cancel, which
   * pays nothing back, under `null`.
   */
  readonly byMethod: ReadonlyArray<{
    readonly method: DocumentMethod | null
    readonly total: number
  }>
}

const daySums = (rows: ReadonlyArray<DocumentSummaryFacts>): DaySums => {
  const rates = new Map<number | null, RateSums>()
  for (const row of rows)
    for (const [rate, sums] of row.rates) {
      const held = rates.get(rate)
      rates.set(rate, {
        base: (held?.base ?? 0) + sums.base,
        tax: (held?.tax ?? 0) + sums.tax,
        total: (held?.total ?? 0) + sums.total,
      })
    }
  return {
    rates,
    tip: sum(rows.map(({ tip }) => tip)),
    rounding: sum(rows.map(({ rounding }) => rounding)),
    overpayment: sum(rows.map(({ overpayment }) => overpayment)),
    total: sum(rows.map(({ total }) => total)),
  }
}

const documentCount = (rows: ReadonlyArray<DocumentSummaryFacts>): number =>
  sum(rows.map(({ first, count }) => (first ? (count ?? 0) : 0)))

/**
 * The summary's rows (`describeSummaryRow`) by day of supply and currency,
 * the latest day first, each day's takings apart from its invoices
 * (closing/0020). Days before `fromDay`, the period's first, are `earlier`.
 */
export const summarizeByDay = (
  rows: ReadonlyArray<DocumentSummaryFacts>,
  fromDay: string
): ReadonlyArray<DocumentDaySummary> =>
  [
    ...Map.groupBy(
      rows,
      ({ suppliedOn, currency }) => `${suppliedOn} ${currency}`
    ).values(),
  ]
    .flatMap(([head, ...rest]): ReadonlyArray<DocumentDaySummary> => {
      if (head === undefined) return []
      const day = head.suppliedOn
      const dayRows = [head, ...rest]
      const takings = dayRows.filter(({ listedAlone }) => !listedAlone)
      const invoices = dayRows.filter(({ listedAlone }) => listedAlone)
      const byMethod = new Map<DocumentMethod | null, number>()
      for (const { method, total } of dayRows)
        byMethod.set(method, (byMethod.get(method) ?? 0) + total)
      return [
        {
          day,
          earlier: day < fromDay,
          currency: head.currency,
          takings,
          takingsSums: daySums(takings),
          takingsCount: documentCount(takings),
          invoices,
          invoiceCount: documentCount(invoices),
          byMethod: [...byMethod].map(([method, total]) => ({ method, total })),
        },
      ]
    })
    .toSorted((one, other) =>
      one.day === other.day
        ? one.currency.localeCompare(other.currency)
        : one.day < other.day
          ? 1
          : -1
    )

/** A part of the month in one currency, summed from its days (closing/0022). */
export interface PeriodSums {
  readonly currency: Currency
  /** Every row of its days, the invoices' too. */
  readonly sums: DaySums
  readonly documentCount: number
  /** All its money by way of payment, adding up to `sums.total`. */
  readonly byMethod: ReadonlyArray<{
    readonly method: DocumentMethod | null
    readonly total: number
  }>
}

const periodSums = (
  days: ReadonlyArray<DocumentDaySummary>
): ReadonlyArray<PeriodSums> =>
  [...Map.groupBy(days, ({ currency }) => currency)].map(
    ([currency, currencyDays]) => {
      const byMethod = new Map<DocumentMethod | null, number>()
      for (const day of currencyDays)
        for (const { method, total } of day.byMethod)
          byMethod.set(method, (byMethod.get(method) ?? 0) + total)
      return {
        currency,
        sums: daySums(
          currencyDays.flatMap(({ takings, invoices }) => [
            ...takings,
            ...invoices,
          ])
        ),
        documentCount: sum(
          currencyDays.map(
            ({ takingsCount, invoiceCount }) => takingsCount + invoiceCount
          )
        ),
        byMethod: [...byMethod].map(([method, total]) => ({ method, total })),
      }
    }
  )

/**
 * The month's figures above accounting's documents (closing/0022): the sum
 * of `summarizeByDay`'s days, so of `doklady-souhrn-….csv`'s rows, those of
 * a day of supply in the month apart from those of an earlier one.
 */
export const summarizeMonth = (
  days: ReadonlyArray<DocumentDaySummary>
): {
  readonly month: ReadonlyArray<PeriodSums>
  readonly earlier: ReadonlyArray<PeriodSums>
} => ({
  month: periodSums(days.filter(({ earlier }) => !earlier)),
  earlier: periodSums(days.filter(({ earlier }) => earlier)),
})

/**
 * Which amount columns a summary needs: the CSV's rates
 * (`summaryRateColumns`, closing/0019), and what it holds beyond them.
 */
export interface DaySummaryColumns {
  readonly rates: ReadonlyArray<number>
  /** Goods at 0 %, exempt supplies (`Osvobozeno`). */
  readonly exempt: boolean
  /** Goods no rate covers (`Bez DPH`). */
  readonly outside: boolean
  readonly tip: boolean
  readonly rounding: boolean
  readonly overpayment: boolean
}

export const daySummaryColumns = (
  days: ReadonlyArray<DocumentDaySummary>,
  accountRates: ReadonlyArray<number>
): DaySummaryColumns => {
  const rows = days.flatMap(({ takings, invoices }) => [
    ...takings,
    ...invoices,
  ])
  return {
    ...summaryRateColumns(rows, accountRates),
    outside: rows.some(({ rates }) => (rates.get(null)?.total ?? 0) !== 0),
    tip: rows.some(({ tip }) => tip !== 0),
    rounding: rows.some(({ rounding }) => rounding !== 0),
    overpayment: rows.some(({ overpayment }) => overpayment !== 0),
  }
}
