// @vitest-environment jsdom
import { documentPrintout } from "@payky/app-shared/document-printout"
import { separatorLine } from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import { afterEach, beforeEach, describe, expect, test } from "vitest"
import { handOutDocumentPrintout } from "./hand-out-document-printout.web.ts"

interface Printed {
  readonly rows: ReadonlyArray<string>
  readonly paper: string
  readonly printoutsInTheApp: number
}

const logo: PrintRaster = {
  width: 96,
  height: 240,
  dots: new Uint8Array(12 * 240).fill(0b11001100),
}

const content = testDocumentContent()
const rows = documentPrintRows(content, { type: "none" }, logo)

describe("handOutDocumentPrintout in the browser", () => {
  let printed: Array<Printed> = []

  beforeEach(() => {
    printed = []
    window.print = () => {
      const printout = document.getElementById("document-printout")
      printed.push({
        rows:
          printout === null
            ? []
            : [...printout.children].map((row) =>
                row.tagName === "IMG" ? "[image]" : (row.textContent ?? "")
              ),
        paper: [...document.querySelectorAll("style")]
          .map((style) => style.textContent)
          .join(""),
        printoutsInTheApp:
          document.querySelectorAll("#document-printout").length,
      })
    }
  })

  afterEach(() => {
    window.dispatchEvent(new Event("afterprint"))
  })

  test("prints in the browser, on paper 58 mm wide, the rows the receipt printer prints in their order, under the image", async () => {
    await expect(handOutDocumentPrintout(documentPrintout(rows))).resolves.toBe(
      true
    )

    expect(printed.map((print) => print.rows)).toEqual([
      rows.map((row) => {
        if (row.type === "image") return "[image]"
        return row.type === "separator" ? separatorLine.text : row.text
      }),
    ])
    expect(printed[0]?.paper).toContain("size: 58mm")
  })

  test("takes the printout away once the browser has printed it", async () => {
    await handOutDocumentPrintout(documentPrintout(rows))

    window.dispatchEvent(new Event("afterprint"))

    expect(document.getElementById("document-printout")).toBeNull()
  })

  test("prints one printout when pressed again before the browser said it printed the first", async () => {
    await handOutDocumentPrintout(documentPrintout(rows))
    await handOutDocumentPrintout(documentPrintout(rows))

    expect(printed.map((print) => print.printoutsInTheApp)).toEqual([1, 1])
    expect(document.querySelectorAll("#document-printout")).toHaveLength(1)
  })
})
