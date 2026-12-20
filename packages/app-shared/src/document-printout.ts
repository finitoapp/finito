import {
  RECEIPT_LINE_WIDTH,
  RECEIPT_WIDTH_DOTS,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { type PaperLine, paperLines, paperType } from "./paper-lines.ts"
import { documentImageSource } from "./use-document-image.ts"

export interface DocumentPrintout {
  readonly widthMm: number
  readonly heightMm: number
  readonly style: string
  readonly body: string
}

interface DrawnRow {
  readonly heightMm: number
  readonly markup: string
}

const dotsPerMm = 8
const paperWidthMm = 58
const printedWidthMm = RECEIPT_WIDTH_DOTS / dotsPerMm
const fontSizeMm = printedWidthMm / RECEIPT_LINE_WIDTH / paperType.advancePerEm
const rowHeightMm = fontSizeMm * paperType.rowHeightPerEm
const marginAboveMm = 4
const roundingSlackBelowMm = 4

export const documentPrintoutInTheAppId = "document-printout-in-the-app"

const escaped = (text: string): string =>
  text.replace(/[&<>"']/gu, (character) => `&#${character.codePointAt(0)};`)

const imageRow = (raster: PrintRaster): DrawnRow => {
  const heightMm = raster.height / dotsPerMm
  return {
    heightMm,
    markup: `<img src="${documentImageSource(raster)}" alt="" style="width:${raster.width / dotsPerMm}mm;height:${heightMm}mm">`,
  }
}

const doubleHeight = "display:block;transform:scaleY(2);transform-origin:top"

const drawnLine = (line: PaperLine): DrawnRow => {
  if (line.type === "image") return imageRow(line.raster)
  const heightMm = line.large ? 2 * rowHeightMm : rowHeightMm
  return {
    heightMm,
    markup: `<div style="height:${heightMm}mm;text-align:${line.align};font-weight:${line.bold ? "bold" : "normal"}">${
      line.large
        ? `<span style="${doubleHeight}">${escaped(line.text)}</span>`
        : escaped(line.text)
    }</div>`,
  }
}

const printoutStyle = (heightMm: number): string => `
@page { size: ${paperWidthMm}mm ${heightMm}mm; margin: 0 }
#document-printout {
  width: ${printedWidthMm}mm;
  margin: 0 auto;
  padding: ${marginAboveMm}mm 0 0;
  color: #000;
  background: #fff;
  font-family: ${paperType.fontFamily};
  font-size: ${fontSizeMm}mm;
  line-height: ${rowHeightMm}mm;
  white-space: pre;
}
#document-printout img { display: block; margin: 0 auto; image-rendering: pixelated }
`

export const documentPrintout = (
  rows: ReadonlyArray<PrintRow>
): DocumentPrintout => {
  const drawn = paperLines(rows).map(drawnLine)
  const heightMm =
    marginAboveMm +
    drawn.reduce((height, row) => height + row.heightMm, 0) +
    roundingSlackBelowMm
  return {
    widthMm: paperWidthMm,
    heightMm,
    style: printoutStyle(heightMm),
    body: `<div id="document-printout" lang="cs">${drawn.map((row) => row.markup).join("")}</div>`,
  }
}

export const documentPrintoutHtml = (printout: DocumentPrintout): string =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${printout.style}</style></head><body style="margin: 0">${printout.body}</body></html>`

const onlyThePrintoutInPrint = `
@media screen { #${documentPrintoutInTheAppId} { display: none } }
@media print {
  html, body { background: #fff !important }
  body > :not(#${documentPrintoutInTheAppId}) { display: none !important }
}
`

export const documentPrintoutInTheApp = (printout: DocumentPrintout): string =>
  `<style>${printout.style}${onlyThePrintoutInPrint}</style>${printout.body}`
