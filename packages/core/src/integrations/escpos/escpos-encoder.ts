import {
  type PrintRaster,
  rasterRowBytes,
} from "../../modules/shared/print-raster.ts"
import type {
  PrintRow,
  PrintRowAlign,
} from "../../modules/shared/print-rows.ts"
import {
  type ReceiptPrinterCharset,
  toPrinterBytes,
  toPrinterText,
} from "./escpos-charsets.ts"

export const RECEIPT_LINE_WIDTH = 32

export const RECEIPT_WIDTH_DOTS = 384

const TEAR_OFF_FEED_LINES = 5

const ESC = 0x1b
const GS = 0x1d
const LF = 0x0a
const INITIALIZE = [ESC, 0x40]
const SELECT_ALIGN = [ESC, 0x61]
const SELECT_EMPHASIS = [ESC, 0x45]
const DOUBLE_HEIGHT = [GS, 0x21, 0x01]
const NORMAL_SIZE = [GS, 0x21, 0x00]
const PRINT_RASTER_AT_NORMAL_SCALE = [GS, 0x76, 0x30, 0]
const RASTER_BAND_ROWS = 24
const PAPER_ROW_BYTES = rasterRowBytes(RECEIPT_WIDTH_DOTS)

const alignCodes = {
  left: 0,
  center: 1,
  right: 2,
} satisfies Record<PrintRowAlign, number>

const codePageSelection = {
  "windows-1250": [],
  cp852: [ESC, 0x74, 18],
  plain: [],
} satisfies Record<ReceiptPrinterCharset, ReadonlyArray<number>>

export const goojprtLatin2Switch = Uint8Array.of(
  ESC,
  0x23,
  0x23,
  0x53,
  0x4c,
  0x41,
  0x4e,
  0x12
)

export interface PrintSection {
  readonly charset: ReceiptPrinterCharset
  readonly rows: ReadonlyArray<PrintRow>
}

export const wrapPrintLine = (text: string): ReadonlyArray<string> => {
  const lines: Array<string> = []
  let rest = text
  while (rest.length > RECEIPT_LINE_WIDTH) {
    const lastSpace = rest.lastIndexOf(" ", RECEIPT_LINE_WIDTH)
    const breakAt = lastSpace > 0 ? lastSpace : RECEIPT_LINE_WIDTH
    lines.push(rest.slice(0, breakAt).trimEnd())
    rest = rest.slice(breakAt).trimStart()
  }
  return [...lines, rest]
}

export const separatorLine: Extract<PrintRow, { type: "text" }> = {
  type: "text",
  text: "-".repeat(RECEIPT_LINE_WIDTH),
  align: "left",
}

const centeredOnPaper = (
  raster: PrintRaster,
  y: number
): ReadonlyArray<number> => {
  const margin = Math.floor((RECEIPT_WIDTH_DOTS - raster.width) / 2)
  const rowStart = y * rasterRowBytes(raster.width)
  const paperRow = new Array<number>(PAPER_ROW_BYTES).fill(0)
  for (let x = 0; x < raster.width; x += 1) {
    const isBlack =
      ((raster.dots[rowStart + (x >> 3)] ?? 0) & (0x80 >> (x & 7))) !== 0
    if (isBlack) {
      const dot = margin + x
      paperRow[dot >> 3] = (paperRow[dot >> 3] ?? 0) | (0x80 >> (dot & 7))
    }
  }
  return paperRow
}

const encodeRaster = (raster: PrintRaster): ReadonlyArray<number> =>
  Array.from(
    { length: Math.ceil(raster.height / RASTER_BAND_ROWS) },
    (_, band) => {
      const top = band * RASTER_BAND_ROWS
      const rows = Math.min(RASTER_BAND_ROWS, raster.height - top)
      return [
        ...PRINT_RASTER_AT_NORMAL_SCALE,
        PAPER_ROW_BYTES,
        0,
        rows,
        0,
        ...Array.from({ length: rows }, (_, row) =>
          centeredOnPaper(raster, top + row)
        ).flat(),
      ]
    }
  ).flat()

const encodeRow = (
  row: PrintRow,
  charset: ReceiptPrinterCharset
): ReadonlyArray<number> => {
  if (row.type === "image") {
    return encodeRaster(row.raster)
  }
  const { text, align, emphasis, size } =
    row.type === "separator" ? separatorLine : row
  const isLarge = size === "large"
  return [
    ...SELECT_ALIGN,
    alignCodes[align],
    ...SELECT_EMPHASIS,
    emphasis === true || isLarge ? 1 : 0,
    ...(isLarge ? DOUBLE_HEIGHT : []),
    ...wrapPrintLine(toPrinterText(text, charset)).flatMap((line) => [
      ...toPrinterBytes(line, charset),
      LF,
    ]),
    ...(isLarge ? NORMAL_SIZE : []),
  ]
}

const encodeSection = ({
  charset,
  rows,
}: PrintSection): ReadonlyArray<number> => [
  ...INITIALIZE,
  ...codePageSelection[charset],
  ...rows.flatMap((row) => encodeRow(row, charset)),
]

export const encodePrint = (
  sections: ReadonlyArray<PrintSection>
): Uint8Array =>
  Uint8Array.from([
    ...sections.flatMap(encodeSection),
    ...Array.from({ length: TEAR_OFF_FEED_LINES }, () => LF),
  ])
