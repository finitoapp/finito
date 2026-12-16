// @vitest-environment jsdom
import { documentPrintout } from "@payky/app-shared/document-printout"
import { separatorLine } from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type {
  DocumentLine,
  TaxDocumentContent,
} from "@payky/core/modules/tax-document/tax-document-types"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import type { FilePrintOptions, FilePrintResult } from "expo-print"
import { beforeEach, describe, expect, test, vi } from "vitest"
import type { ShareFileOutcome } from "./share-file-flow.ts"

const generatedPdf = "%PDF-1.4\n%generated\n"
const printedUri = "file:///cache/Print/generated.pdf"

const fake = vi.hoisted(() => ({
  printed: [] as Array<FilePrintOptions>,
  print: (): Promise<FilePrintResult> =>
    Promise.reject(new Error("no print set up")),
  deleted: [] as Array<string>,
  shared: [] as Array<{
    readonly filename: string
    readonly mimeType: string
    readonly bytes: Uint8Array
  }>,
  shareOutcome: "handedOff" as ShareFileOutcome,
}))

vi.mock("expo-print", () => ({
  printToFileAsync: (options: FilePrintOptions) => {
    fake.printed.push(options)
    return fake.print()
  },
}))
vi.mock("expo-file-system", () => ({
  File: class {
    readonly uri: string
    constructor(uri: string) {
      this.uri = uri
    }
    delete() {
      fake.deleted.push(this.uri)
    }
  },
}))
vi.mock("./share-file", () => ({
  shareFile: async (input: (typeof fake.shared)[number]) => {
    fake.shared.push(input)
    return fake.shareOutcome
  },
}))

const { handOutDocumentPrintout } = await import(
  "./hand-out-document-printout.ts"
)

const printsThePdf = (): Promise<FilePrintResult> =>
  Promise.resolve({
    uri: printedUri,
    numberOfPages: 1,
    base64: btoa(generatedPdf),
  })

const line = (name: string): DocumentLine => ({
  itemId: name,
  catalogItemId: null,
  name,
  quantity: 1,
  unitAmount: 1_000,
  amount: 1_000,
  discount: 0,
  ratePercentage: 2100,
  rateName: "Základní",
})

const logo: PrintRaster = {
  width: 200,
  height: 240,
  dots: new Uint8Array(25 * 240).fill(0b10101010),
}

const handOut = (content: TaxDocumentContent, image: PrintRaster | null) =>
  handOutDocumentPrintout(
    documentPrintout(documentPrintRows(content, { type: "none" }, image)),
    content.number
  )

const millimetres = (points: number | undefined): number =>
  ((points ?? 0) * 25.4) / 72

const drawnRows = (html: string | undefined): ReadonlyArray<string> => {
  const printout = new DOMParser()
    .parseFromString(html ?? "", "text/html")
    .getElementById("document-printout")
  return printout === null
    ? []
    : [...printout.children].map((row) =>
        row.tagName === "IMG" ? "[image]" : (row.textContent ?? "")
      )
}

beforeEach(() => {
  fake.printed = []
  fake.print = printsThePdf
  fake.deleted = []
  fake.shared = []
  fake.shareOutcome = "handedOff"
})

describe("handOutDocumentPrintout on Android", () => {
  test("prints a longer document on a taller PDF page 58 mm wide, at the text's own size, and shares it named by its number", async () => {
    const short = testDocumentContent()
    const long = testDocumentContent({
      number: "K7QM-2027-000043",
      lines: Array.from({ length: 40 }, (_, index) =>
        line(`Položka ${index + 1}`)
      ),
    })

    await expect(handOut(short, null)).resolves.toBe(true)
    await expect(handOut(long, null)).resolves.toBe(true)

    const [shortPdf, longPdf] = fake.printed
    expect(Math.round(millimetres(shortPdf?.width))).toBe(58)
    expect(Math.round(millimetres(longPdf?.width))).toBe(58)
    expect(longPdf?.height ?? 0).toBeGreaterThan(shortPdf?.height ?? 0)
    expect(fake.printed.map((pdf) => pdf.textZoom)).toEqual([100, 100])
    expect(
      fake.shared.map(({ filename, mimeType, bytes }) => ({
        filename,
        mimeType,
        pdf: new TextDecoder().decode(bytes),
      }))
    ).toEqual([
      {
        filename: "K7QM-2027-000042.pdf",
        mimeType: "application/pdf",
        pdf: generatedPdf,
      },
      {
        filename: "K7QM-2027-000043.pdf",
        mimeType: "application/pdf",
        pdf: generatedPdf,
      },
    ])
  })

  test("asks for a PDF page at least as long as the document's printout, so one page holds every row", async () => {
    const content = testDocumentContent({
      lines: Array.from({ length: 40 }, (_, index) =>
        line(`Položka ${index + 1}`)
      ),
    })
    const printout = documentPrintout(
      documentPrintRows(content, { type: "none" }, logo)
    )

    await handOutDocumentPrintout(printout, content.number)

    const [pdf] = fake.printed
    expect(millimetres(pdf?.height)).toBeGreaterThanOrEqual(printout.heightMm)
    expect(pdf?.base64).toBe(true)
  })

  test("hands the print module every row the receipt printer prints, in its order, under the image", async () => {
    const content = testDocumentContent({
      lines: [line("Espresso"), line("Croissant"), line("Domácí koláč")],
    })

    await handOut(content, logo)

    expect(drawnRows(fake.printed[0]?.html)).toEqual(
      documentPrintRows(content, { type: "none" }, logo).map((row) => {
        if (row.type === "image") return "[image]"
        return row.type === "separator" ? separatorLine.text : row.text
      })
    )
  })

  test("removes the PDF the print module wrote once its bytes are read", async () => {
    await handOut(testDocumentContent(), null)

    expect(fake.deleted).toEqual([printedUri])
  })

  test.each([
    {
      when: "the print module fails",
      print: () => Promise.reject(new Error("the web view did not load")),
      shareOutcome: "handedOff" as const,
      deleted: [],
    },
    {
      when: "the print module returns no bytes",
      print: () => Promise.resolve({ uri: printedUri, numberOfPages: 1 }),
      shareOutcome: "handedOff" as const,
      deleted: [printedUri],
    },
    {
      when: "no share sheet is there",
      print: printsThePdf,
      shareOutcome: "unavailable" as const,
      deleted: [printedUri],
    },
  ])(
    "says the document was not handed out, and leaves no PDF behind, when $when",
    async ({ print, shareOutcome, deleted }) => {
      fake.print = print
      fake.shareOutcome = shareOutcome

      await expect(handOut(testDocumentContent(), null)).resolves.toBe(false)
      expect(fake.deleted).toEqual(deleted)
    }
  )
})
