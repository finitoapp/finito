// @vitest-environment jsdom
import {
  createIdFromString,
  type Query,
  type Row,
  testCreateRun,
} from "@evolu/common"
import { documentImageSource } from "@payky/app-shared/use-document-image"
import { useEvoluQueryFor } from "@payky/app-shared/use-evolu-query-for"
import type { EvoluSchema } from "@payky/core/evolu/schema"
import { separatorLine } from "@payky/core/integrations/escpos/escpos-encoder"
import { saveDocumentImage } from "@payky/core/modules/legal-entity/legal-entity-actions"
import type { EvoluDep } from "@payky/core/modules/shared/evolu-deps"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { TaxDocumentContent } from "@payky/core/modules/tax-document/tax-document-types"
import type {
  DocumentEet,
  IssuedDocument,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { createInProcessLockManager } from "@payky/core/runtime/in-process-lock-manager"
import { createEvoluTest } from "@payky/core/testing/evolu"
import { evoluTestDeps } from "@payky/core/testing/evolu-deps"
import { testDocumentContent } from "@payky/core/testing/tax-documents"
import { act, Suspense } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { DocumentPrintoutButton } from "./document-printout-button.tsx"

type Evolu = EvoluDep["evolu"]

Object.defineProperty(navigator, "locks", {
  value: createInProcessLockManager(),
  configurable: true,
})

const state = vi.hoisted(() => ({
  evolu: undefined as unknown,
  insideCapacitor: false,
}))

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => state.insideCapacitor },
}))
vi.mock("@/hooks/use-evolu-query.ts", () => ({
  useEvoluQuery: <R extends Row>(query: Query<EvoluSchema, R>) =>
    useEvoluQueryFor(state.evolu as Evolu, query),
}))
vi.mock("@/hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const printLabel = "paymentDetail.taxDocument.printInBrowser"
const shownLabel = "the rest of the document"
const confirmed: DocumentEet = {
  type: "confirmed",
  pok: "b3a09b52-7c87-4014-a496-4c7a53cf9125-03",
}

const logo: PrintRaster = {
  width: 96,
  height: 240,
  dots: new Uint8Array(12 * 240).fill(0b11001100),
}

const issued = (content: TaxDocumentContent): IssuedDocument => ({
  id: createIdFromString<"TaxDocument">("document"),
  deviceId: createIdFromString<"Device">("till"),
  content,
  eet: confirmed,
})

interface Printed {
  readonly rows: ReadonlyArray<HTMLElement>
  readonly paper: string
  readonly printoutsInTheApp: number
}

const asHtmlElement = (element: Element): HTMLElement => {
  if (!(element instanceof HTMLElement)) throw new Error("not a printout row")
  return element
}

const asPrinted = (row: HTMLElement): string =>
  row instanceof HTMLImageElement ? "[image]" : (row.textContent ?? "")

const printerRows = (
  content: TaxDocumentContent,
  image: PrintRaster | null
): ReadonlyArray<string> =>
  documentPrintRows(content, confirmed, image).map((row) => {
    if (row.type === "image") return "[image]"
    return row.type === "separator" ? separatorLine.text : row.text
  })

describe("DocumentPrintoutButton", () => {
  let root: Root | null = null
  const container = document.body.appendChild(document.createElement("div"))
  let printed: Array<Printed> = []

  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    state.insideCapacitor = false
    printed = []
    window.print = () => {
      const printout = document.getElementById("document-printout")
      printed.push({
        rows:
          printout === null ? [] : [...printout.children].map(asHtmlElement),
        paper: [...document.querySelectorAll("style")]
          .map((style) => style.textContent)
          .join(""),
        printoutsInTheApp:
          document.querySelectorAll("#document-printout").length,
      })
    }
  })

  afterEach(async () => {
    window.dispatchEvent(new Event("afterprint"))
    await act(async () => {
      root?.unmount()
    })
    root = null
  })

  const show = async (evolu: Evolu, document: IssuedDocument) => {
    state.evolu = evolu
    root = createRoot(container)
    await act(async () => {
      root?.render(
        <Suspense fallback={null}>
          <DocumentPrintoutButton issued={document} />
          <p>{shownLabel}</p>
        </Suspense>
      )
    })
    await vi.waitFor(() => expect(container.textContent).toContain(shownLabel))
  }

  const printButton = () =>
    [...container.querySelectorAll("button")].find(
      (button) => button.textContent === printLabel
    )

  const pressPrint = async () => {
    await act(async () => {
      printButton()?.click()
    })
    const last = printed.at(-1)
    if (last === undefined) throw new Error("nothing was printed")
    return last
  }

  test("prints in the browser, on paper 58 mm wide, the rows the receipt printer prints in their order, under the account's image", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    await run.orThrow(saveDocumentImage(logo))
    const content = testDocumentContent()
    await show(evolu, issued(content))

    const print = await pressPrint()

    expect(print.rows.map(asPrinted)).toEqual(printerRows(content, logo))
    expect(print.rows[0]?.getAttribute("src")).toBe(documentImageSource(logo))
    expect(print.paper).toContain("size: 58mm")
  })

  test("draws the business bold at the height of two rows with its letters at double height, and the heading bold", async () => {
    await using testEvolu = await createEvoluTest()
    await show(testEvolu.evolu, issued(testDocumentContent()))

    const print = await pressPrint()
    const rowShowing = (text: string) => {
      const row = print.rows.find((found) => asPrinted(found) === text)
      if (row === undefined) throw new Error(text)
      const letters = row.firstElementChild
      return {
        height: row.style.height,
        weight: row.style.fontWeight,
        letters: letters instanceof HTMLElement ? letters.style.transform : "",
      }
    }

    expect(rowShowing("Číslo: K7QM-2027-000042")).toEqual({
      height: "3mm",
      weight: "normal",
      letters: "",
    })
    expect(rowShowing("Kavárna U Lípy")).toEqual({
      height: "6mm",
      weight: "bold",
      letters: "scaleY(2)",
    })
    expect(rowShowing("Zjednodušený daňový doklad")).toEqual({
      height: "3mm",
      weight: "bold",
      letters: "",
    })
  })

  test("shows an item named like markup as its own text", async () => {
    await using testEvolu = await createEvoluTest()
    const name = '<img src="x" onerror="alert(1)">'
    const [line] = testDocumentContent().lines
    if (line === undefined) throw new Error("no line")
    await show(
      testEvolu.evolu,
      issued(testDocumentContent({ lines: [{ ...line, name }] }))
    )

    const print = await pressPrint()

    expect(print.rows.map(asPrinted)).toContain(name)
    expect(print.rows.some((row) => row instanceof HTMLImageElement)).toBe(
      false
    )
  })

  test("takes the printout away once the browser has printed it", async () => {
    await using testEvolu = await createEvoluTest()
    await show(testEvolu.evolu, issued(testDocumentContent()))
    await pressPrint()

    window.dispatchEvent(new Event("afterprint"))

    expect(document.getElementById("document-printout")).toBeNull()
  })

  test("prints one printout when pressed again before the browser said it printed the first", async () => {
    await using testEvolu = await createEvoluTest()
    await show(testEvolu.evolu, issued(testDocumentContent()))

    await pressPrint()
    await pressPrint()

    expect(printed.map((print) => print.printoutsInTheApp)).toEqual([1, 1])
    expect(document.querySelectorAll("#document-printout")).toHaveLength(1)
  })

  test("offers no print in the Capacitor shell, whose web view has none", async () => {
    await using testEvolu = await createEvoluTest()
    state.insideCapacitor = true

    await show(testEvolu.evolu, issued(testDocumentContent()))

    expect(printButton()).toBeUndefined()
    expect(container.querySelector("button")).toBeNull()
  })

  test("holds the print while the document is sent to EET, and offers it by itself at the deadline, printing EET: čeká na potvrzení", async () => {
    await using testEvolu = await createEvoluTest()
    const content = testDocumentContent()
    await show(testEvolu.evolu, {
      ...issued(content),
      eet: { type: "sending", printableAt: TimestampMs(Date.now() + 2_000) },
    })

    const held = container.querySelector("button")
    expect(held?.textContent).toBe("paymentDetail.taxDocument.sendingToEet")
    expect(held?.disabled).toBe(true)
    expect(printButton()).toBeUndefined()

    await vi.waitFor(() => expect(printButton()?.disabled).toBe(false), {
      timeout: 5_000,
    })
    const print = await pressPrint()

    expect(print.rows.map(asPrinted).slice(-2)).toEqual([
      separatorLine.text,
      "EET: čeká na potvrzení",
    ])
  })
})
