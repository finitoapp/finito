import { normalizedPrintText } from "@payky/core/integrations/escpos/escpos-charsets"
import {
  separatorLine,
  wrapPrintLine,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type {
  PrintRow,
  PrintRowAlign,
} from "@payky/core/modules/shared/print-rows"

/** One line of the paper, as the receipt printer prints it. */
export type PaperLine =
  | {
      readonly type: "text"
      readonly text: string
      readonly align: PrintRowAlign
      readonly bold: boolean
      readonly large: boolean
    }
  | { readonly type: "image"; readonly raster: PrintRaster }

/**
 * The printed rows line by line, as the printer prints them: the text it
 * reads, wrapped where it wraps it, emphasized and large rows bold. Every
 * drawing of a receipt goes through it, the browser's print and the receipt
 * viewer (`documentPrintout`) and the app's preview (`ReceiptPreview`), so
 * they all show the same paper.
 */
export const paperLines = (
  rows: ReadonlyArray<PrintRow>
): ReadonlyArray<PaperLine> =>
  rows.flatMap((row): ReadonlyArray<PaperLine> => {
    if (row.type === "image") return [{ type: "image", raster: row.raster }]
    const text = row.type === "separator" ? separatorLine : row
    const large = text.size === "large"
    return wrapPrintLine(normalizedPrintText(text.text)).map((line) => ({
      type: "text",
      text: line,
      align: text.align,
      bold: text.emphasis === true || large,
      large,
    }))
  })

/**
 * The type the paper is drawn in: a monospace font whose 32 characters fill
 * the printed width, each row 1.2 times the font's size high (a large row
 * twice that, its letters stretched to it), as the printer's rows are.
 */
export const paperType = {
  fontFamily: `"Courier New", Courier, "Liberation Mono", monospace`,
  advancePerEm: 0.6,
  rowHeightPerEm: 1.2,
} as const
