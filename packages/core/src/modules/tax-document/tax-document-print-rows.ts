import {
  RECEIPT_LINE_WIDTH,
  wrapPrintLine,
} from "../../integrations/escpos/escpos-encoder.ts"
import type { PrintRow } from "../shared/print-rows.ts"
import {
  type DocumentTextLine,
  type DocumentTextRecapRow,
  documentRecapColumns,
  documentText,
} from "./tax-document-text.ts"
import type { TaxDocumentContent } from "./tax-document-types.ts"

const separator: PrintRow = { type: "separator" }

const left = (text: string): PrintRow => ({ type: "text", text, align: "left" })

const keptWithTheNextWord = (text: string): string =>
  text.replace(/(^|\s)(\p{L})\s/gu, "$1$2\u00a0")

const centered = (text: string): ReadonlyArray<PrintRow> =>
  wrapPrintLine(keptWithTheNextWord(text)).map((line) => ({
    type: "text",
    text: line.replace(/\s/gu, " "),
    align: "center",
  }))

const amountOnTheRight = (
  text: string,
  amount: string
): ReadonlyArray<PrintRow> =>
  text.length + 1 + amount.length <= RECEIPT_LINE_WIDTH
    ? [left(text + amount.padStart(RECEIPT_LINE_WIDTH - text.length))]
    : [left(text), left(amount.padStart(RECEIPT_LINE_WIDTH))]

const lineRows = (line: DocumentTextLine): ReadonlyArray<PrintRow> => [
  ...wrapPrintLine(line.name).map(left),
  ...amountOnTheRight(
    `  ${line.quantity} x ${line.unitPrice}${
      line.rate === null ? "" : `  ${documentRecapColumns.vat} ${line.rate}`
    }`,
    line.amount
  ),
  ...(line.discount === null
    ? []
    : amountOnTheRight(`  ${line.discount.label}`, line.discount.value)),
  ...(line.exemption === null ? [] : [left(`  ${line.exemption}`)]),
]

const longestRecapFigure = 8
const baseColumnEnd = 14
const figureColumnWidth = 9

const fitsTheTable = (row: DocumentTextRecapRow): boolean =>
  [row.base, row.vat, row.total].every(
    (figure) => figure === null || figure.length <= longestRecapFigure
  ) &&
  (row.base === null || row.rate.length + 1 + row.base.length <= baseColumnEnd)

const recapRows = (
  recap: ReadonlyArray<DocumentTextRecapRow>
): ReadonlyArray<PrintRow> => {
  const { rate, base, vat, total } = documentRecapColumns
  const isTable = recap.every(fitsTheTable)
  const hasRatedRow = recap.some((row) => row.base !== null)
  const tableRow = (cells: {
    readonly rate: string
    readonly base: string
    readonly vat: string
    readonly total: string
  }): PrintRow =>
    left(
      cells.rate +
        cells.base.padStart(baseColumnEnd - cells.rate.length) +
        cells.vat.padStart(figureColumnWidth) +
        cells.total.padStart(figureColumnWidth)
    )

  return [
    ...(isTable && hasRatedRow ? [tableRow({ rate, base, vat, total })] : []),
    ...recap.flatMap((row) => {
      if (row.base === null || row.vat === null) {
        return amountOnTheRight(row.rate, row.total)
      }
      return isTable
        ? [tableRow({ ...row, base: row.base, vat: row.vat })]
        : [
            left(`${vat} ${row.rate}`),
            ...amountOnTheRight(`  ${base}`, row.base),
            ...amountOnTheRight(`  ${vat}`, row.vat),
            ...amountOnTheRight(`  ${total}`, row.total),
          ]
    }),
  ]
}

const eetCodeRows = (code: string): ReadonlyArray<PrintRow> => {
  const groups = code.split("-")
  return (
    groups.length > 4
      ? [`${groups.slice(0, 4).join("-")}-`, groups.slice(4).join("-")]
      : [code]
  ).map(left)
}

export const documentPrintRows = (
  document: TaxDocumentContent,
  eetCode: string | null
): ReadonlyArray<PrintRow> => {
  const text = documentText(document, eetCode)
  return [
    ...text.seller.flatMap(centered),
    separator,
    ...centered(text.heading),
    ...text.facts.map((fact) => left(`${fact.label}: ${fact.value}`)),
    separator,
    ...text.lines.flatMap(lineRows),
    ...(text.recap.length === 0 ? [] : [separator, ...recapRows(text.recap)]),
    separator,
    ...text.totals.flatMap((row) => amountOnTheRight(row.label, row.value)),
    left(`${text.paymentMethod.label}: ${text.paymentMethod.value}`),
    ...(text.eetCode === null
      ? []
      : [
          separator,
          left(`${text.eetCode.label}:`),
          ...eetCodeRows(text.eetCode.value),
        ]),
  ]
}
