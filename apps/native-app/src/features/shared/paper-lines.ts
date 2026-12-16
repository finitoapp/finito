import {
  RECEIPT_LINE_WIDTH,
  separatorLine,
  wrapPrintLine,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"

/** A line of the receipt preview, as wide as the paper (32 characters). */
export type PaperLine =
  | {
      readonly type: "text"
      readonly text: string
      readonly bold: boolean
      readonly large: boolean
    }
  | { readonly type: "image"; readonly raster: PrintRaster }

const padded = (text: string, align: "left" | "center" | "right"): string => {
  if (align === "left") return text.padEnd(RECEIPT_LINE_WIDTH)
  if (align === "right") return text.padStart(RECEIPT_LINE_WIDTH)
  const before = Math.floor((RECEIPT_LINE_WIDTH - text.length) / 2)
  return `${" ".repeat(Math.max(0, before))}${text}`.padEnd(RECEIPT_LINE_WIDTH)
}

/**
 * The printed rows as the paper shows them, each padded to the paper's 32
 * characters by its alignment, so a monospace block draws them as the
 * printer does (`documentPrintout` wraps them the same way).
 */
export const paperLines = (
  rows: ReadonlyArray<PrintRow>
): ReadonlyArray<PaperLine> =>
  rows.flatMap((row): ReadonlyArray<PaperLine> => {
    if (row.type === "image") return [{ type: "image", raster: row.raster }]
    const text = row.type === "separator" ? separatorLine : row
    const large = text.size === "large"
    return wrapPrintLine(text.text).map((line) => ({
      type: "text",
      text: padded(line, text.align),
      bold: text.emphasis === true || large,
      large,
    }))
  })
