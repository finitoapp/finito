// @vitest-environment jsdom
import { encodePrint } from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import { documentPrintout, documentPrintoutHtml } from "./document-printout.ts"

const ESC = 0x1b
const GS = 0x1d
const LF = 0x0a
const INITIALIZE = 0x40

const heightOf = (rows: ReadonlyArray<PrintRow>): number =>
  documentPrintout(rows).heightMm

const espresso: PrintRow = { type: "text", text: "Espresso", align: "left" }

const imageOfHeight = (height: number): PrintRaster => ({
  width: 384,
  height,
  dots: new Uint8Array(48 * height).fill(0b10101010),
})

const oneRowMm = heightOf([espresso]) - heightOf([])

const printedOnPaper = (
  rows: ReadonlyArray<PrintRow>
): ReadonlyArray<string> => {
  const bytes = encodePrint([{ charset: "windows-1250", rows }])
  const decoder = new TextDecoder("windows-1250")
  const lines: Array<string> = []
  let line: Array<number> = []
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index]
    if (byte === ESC) {
      index += bytes[index + 1] === INITIALIZE ? 1 : 2
    } else if (byte === GS) {
      index += 2
    } else if (byte === LF) {
      lines.push(decoder.decode(Uint8Array.from(line)))
      line = []
    } else if (byte !== undefined) {
      line.push(byte)
    }
  }
  return lines.filter((printed) => printed !== "")
}

const drawnRows = (
  rows: ReadonlyArray<PrintRow>
): ReadonlyArray<HTMLElement> => {
  const drawn = new DOMParser()
    .parseFromString(documentPrintoutHtml(documentPrintout(rows)), "text/html")
    .getElementById("document-printout")
  return drawn === null
    ? []
    : [...drawn.children].filter((row) => row instanceof HTMLElement)
}

const drawnText = (rows: ReadonlyArray<PrintRow>): ReadonlyArray<string> =>
  drawnRows(rows).map((row) => row.textContent ?? "")

describe("documentPrintout", () => {
  test("is 58 mm wide and asks the browser for paper of its own height", () => {
    const printout = documentPrintout([espresso])

    expect(printout.widthMm).toBe(58)
    expect(printout.style).toContain(`size: 58mm ${printout.heightMm}mm`)
  })

  test("draws every row the receipt printer prints, in its order, as the printer reads an item's name", () => {
    const [line] = testDocumentContent().lines
    if (line === undefined) throw new Error("no line")
    const rows = documentPrintRows(
      testDocumentContent({
        lines: [{ ...line, name: "Polévka\tdne\ns domácím chlebem" }],
      }),
      { type: "confirmed", pok: "b3a09b52-7c87-4014-a496-4c7a53cf9125-03" },
      null
    )

    expect(drawnText(rows)).toEqual(printedOnPaper(rows))
    expect(drawnText(rows)).toContain("Polévka dne s domácím chlebem")
  })

  test("ends with the document's footer as the printer prints it", () => {
    const rows = documentPrintRows(
      testDocumentContent({ footer: "Děkujeme za návštěvu!\nWi-Fi: lipa" }),
      { type: "confirmed", pok: "b3a09b52-7c87-4014-a496-4c7a53cf9125-03" },
      null
    )

    expect(drawnText(rows)).toEqual(printedOnPaper(rows))
    expect(drawnText(rows).slice(-2)).toEqual([
      "Děkujeme za návštěvu!",
      "Wi-Fi: lipa",
    ])
  })

  test("draws a part of a line as the printer prints it, beside its rate or with the rate on the next row", () => {
    const [line] = testDocumentContent().lines
    if (line === undefined) throw new Error("no line")
    const rows = documentPrintRows(
      testDocumentContent({
        lines: [
          { ...line, name: "Tiramisu", amount: 5_000, partOf: 40_000 },
          {
            ...line,
            name: "Degustační menu",
            amount: 125_000,
            partOf: 1_240_000,
          },
        ],
      }),
      { type: "none" },
      null
    )

    expect(drawnText(rows)).toEqual(printedOnPaper(rows))
    expect(drawnText(rows)).toEqual(
      expect.arrayContaining([
        "  část 50,00 z 400,00  DPH 21 %",
        "  část 1 250,00 z 12 400,00",
        "  DPH 21 %              1 250,00",
      ])
    )
  })

  test("draws an image first and the rows after it", () => {
    const rows = documentPrintRows(
      testDocumentContent(),
      { type: "none" },
      imageOfHeight(240)
    )

    const [image, ...textRows] = drawnRows(rows)

    expect(image?.tagName).toBe("IMG")
    expect(textRows.map((row) => row.textContent)).toEqual(
      printedOnPaper(rows.filter((row) => row.type !== "image"))
    )
  })

  test("draws a large row bold at the height of two rows, its letters at double height", () => {
    const drawn = (row: HTMLElement | undefined) => {
      const letters = row?.firstElementChild
      return {
        height: row?.style.height,
        weight: row?.style.fontWeight,
        letters: letters instanceof HTMLElement ? letters.style.transform : "",
      }
    }

    const [large, plain] = drawnRows([{ ...espresso, size: "large" }, espresso])

    expect(drawn(large)).toEqual({
      height: "6mm",
      weight: "bold",
      letters: "scaleY(2)",
    })
    expect(drawn(plain)).toEqual({
      height: "3mm",
      weight: "normal",
      letters: "",
    })
  })

  test("grows by one row for each plain, strong and separator row", () => {
    expect(
      heightOf([
        espresso,
        { ...espresso, emphasis: true },
        { type: "separator" },
      ]) - heightOf([])
    ).toBe(3 * oneRowMm)
  })

  test("counts a large row as two", () => {
    expect(heightOf([{ ...espresso, size: "large" }]) - heightOf([])).toBe(
      2 * oneRowMm
    )
  })

  test("adds an image 240 dots high as 30 mm, at 8 dots per mm", () => {
    expect(
      heightOf([{ type: "image", raster: imageOfHeight(240) }]) - heightOf([])
    ).toBe(30)
  })

  test("takes as many rows for a long row as the printer wraps it into", () => {
    const longName: PrintRow = {
      type: "text",
      text: "Polévka dne s domácím chlebem a máslem",
      align: "left",
    }

    expect(heightOf([longName]) - heightOf([])).toBe(2 * oneRowMm)
  })
})
