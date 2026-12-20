import {
  RECEIPT_LINE_WIDTH,
  wrapPrintLine,
} from "../../integrations/escpos/escpos-encoder.ts"
import type { PrintRaster } from "../shared/print-raster.ts"
import type { PrintRow } from "../shared/print-rows.ts"
import {
  type DocumentTextLine,
  type DocumentTextRecapRow,
  type DocumentTextRow,
  documentEetRow,
  documentRecapColumns,
  documentText,
} from "./tax-document-text.ts"
import type { TaxDocumentContent } from "./tax-document-types.ts"
import type { DocumentEet } from "./tax-document-utils.ts"

type TextRow = Extract<PrintRow, { type: "text" }>

const separator: PrintRow = { type: "separator" }

const left = (text: string): TextRow => ({ type: "text", text, align: "left" })

const strong = (rows: ReadonlyArray<TextRow>): ReadonlyArray<TextRow> =>
  rows.map((row): TextRow => ({ ...row, emphasis: true }))

const large = (rows: ReadonlyArray<TextRow>): ReadonlyArray<TextRow> =>
  rows.map((row): TextRow => ({ ...row, size: "large" }))

const withTheFirstLarge = (
  blocks: ReadonlyArray<ReadonlyArray<TextRow>>
): ReadonlyArray<TextRow> =>
  blocks.flatMap((rows, index) => (index === 0 ? large(rows) : rows))

const labeledRow = (row: DocumentTextRow): TextRow =>
  left(`${row.label}: ${row.value}`)

const keptWithTheNextWord = (text: string): string =>
  // A lookbehind, so the space after one one-letter word still lets the
  // next one match, as in "a v Praze".
  text.replace(/(?<=(?:^|\s)\p{L})\s/gu, "\u00a0")

const centered = (text: string): ReadonlyArray<TextRow> =>
  wrapPrintLine(keptWithTheNextWord(text)).map((line) => ({
    type: "text",
    text: line.replace(/\s/gu, " "),
    align: "center",
  }))

const amountOnTheRight = (
  text: string,
  amount: string
): ReadonlyArray<TextRow> =>
  text.length + 1 + amount.length <= RECEIPT_LINE_WIDTH
    ? [left(text + amount.padStart(RECEIPT_LINE_WIDTH - text.length))]
    : [left(text), left(amount.padStart(RECEIPT_LINE_WIDTH))]

const whatWasPaid = (line: DocumentTextLine): ReadonlyArray<TextRow> => {
  const rate =
    line.rate === null ? "" : `  ${documentRecapColumns.vat} ${line.rate}`
  if (line.part === null) {
    return amountOnTheRight(
      `  ${line.quantity} x ${line.unitPrice}${rate}`,
      line.amount
    )
  }
  const part = `  ${line.part.paid} ${line.part.ofTheLine}`
  if (part.length + rate.length <= RECEIPT_LINE_WIDTH) {
    return amountOnTheRight(part + rate, line.amount)
  }
  return [
    ...(part.length <= RECEIPT_LINE_WIDTH
      ? [left(part)]
      : [left(`  ${line.part.paid}`), left(`  ${line.part.ofTheLine}`)]),
    ...amountOnTheRight(rate, line.amount),
  ]
}

const lineRows = (line: DocumentTextLine): ReadonlyArray<PrintRow> => [
  ...wrapPrintLine(line.name).map(left),
  ...whatWasPaid(line),
  ...(line.unitPriceWithoutVat === null
    ? []
    : [left(`  ${line.unitPriceWithoutVat}`)]),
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
  }): TextRow =>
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

/**
 * The EET block a document prints above its footer (tax-document/0036): the POK on
 * rows of its own, or that EET has yet to confirm it, and nothing for a
 * document whose EET row is none.
 */
export const documentEetPrintRows = (
  eet: DocumentEet
): ReadonlyArray<PrintRow> => {
  const row = documentEetRow(eet)
  if (row === null) return []
  return eet.type === "confirmed"
    ? [separator, left(`${row.label}:`), ...eetCodeRows(eet.pok)]
    : [separator, left(`${row.label}: ${row.value}`)]
}

export const documentPrintRows = (
  document: TaxDocumentContent,
  eet: DocumentEet,
  accountImage: PrintRaster | null
): ReadonlyArray<PrintRow> => {
  const text = documentText(document, eet)
  return [
    ...(accountImage === null
      ? []
      : [{ type: "image", raster: accountImage } as const]),
    ...withTheFirstLarge(text.seller.map(centered)),
    separator,
    ...strong(centered(text.heading)),
    ...(text.taxStatus === null ? [] : strong(centered(text.taxStatus))),
    ...text.facts.map(labeledRow),
    ...(text.buyer === null
      ? []
      : [
          separator,
          left(`${text.buyer.label}:`),
          ...text.buyer.rows.flatMap((row) => wrapPrintLine(row).map(left)),
        ]),
    separator,
    ...text.lines.flatMap(lineRows),
    ...(text.partOfPayment === null ? [] : [left(text.partOfPayment)]),
    ...(text.recap.length === 0 ? [] : [separator, ...recapRows(text.recap)]),
    separator,
    ...large(amountOnTheRight(text.total.label, text.total.value)),
    ...text.belowTotal.flatMap((row) => amountOnTheRight(row.label, row.value)),
    ...(text.method === null ? [] : [labeledRow(text.method)]),
    ...documentEetPrintRows(eet),
    ...(text.footer.length === 0
      ? []
      : [separator, ...text.footer.flatMap(centered)]),
  ]
}
