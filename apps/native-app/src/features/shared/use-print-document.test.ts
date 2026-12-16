import { createIdFromString, ok } from "@evolu/common"
import type { PrintSection } from "@payky/core/integrations/escpos/escpos-encoder"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import {
  testCorrectiveDocumentContent,
  testDocumentContent,
} from "@payky/core/testing/tax-documents"
import { beforeEach, expect, test, vi } from "vitest"

const fake = vi.hoisted(() => ({
  slots: [] as Array<unknown>,
  index: 0,
  loadAccountImage: (): Promise<ReadonlyArray<unknown>> => Promise.resolve([]),
  hasPrinter: true,
  printedTo: [] as Array<string>,
  printedRows: [] as Array<string>,
  toasts: [] as Array<string>,
}))

vi.mock("react", () => {
  const slot = <T>(create: () => T): T => {
    const index = fake.index
    fake.index += 1
    if (!(index in fake.slots)) fake.slots[index] = create()
    return fake.slots[index] as T
  }
  return {
    useState: <T>(initial: T) => {
      const state = slot(() => ({ value: initial }))
      return [
        state.value,
        (next: T) => {
          state.value = next
        },
      ]
    },
    useRef: <T>(current: T) => slot(() => ({ current })),
  }
})
vi.mock("jotai", () => ({
  useAtomValue: () => ({ loadQuery: () => fake.loadAccountImage() }),
}))
vi.mock("../../atoms/evolu.ts", () => ({ evoluAtom: {} }))
vi.mock("@payky/core/evolu/device-account", () => ({
  receiptPrinterQuery: {},
  receiptPrinterOf: () =>
    fake.hasPrinter
      ? { address: "00:11:22:33:44:55", charset: "windows-1250" }
      : null,
}))
vi.mock("../../hooks/use-evolu-query.ts", () => ({
  useDeviceEvoluQuery: () => ({ data: [] }),
}))
vi.mock("../../hooks/use-toast.ts", () => ({
  useToast: () => ({
    error: (message: string) => fake.toasts.push(`error ${message}`),
    success: (message: string) => fake.toasts.push(`success ${message}`),
  }),
}))
vi.mock("../../hooks/use-translation.ts", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock("../../platform/receipt-printer.ts", () => ({
  withBuiltInPrinter: (stored: unknown) => stored,
  printOnReceiptPrinter: async (
    address: string,
    sections: ReadonlyArray<PrintSection>
  ) => {
    fake.printedTo.push(address)
    fake.printedRows.push(
      sections
        .flatMap((section) => section.rows)
        .map((row) => (row.type === "text" ? row.text : ""))
        .join("\n")
    )
    return ok("printed")
  },
}))

const { usePrintDocument } = await import("./use-print-document.ts")

const render = () => {
  fake.index = 0
  const documentPrint = usePrintDocument()
  if (documentPrint === null) throw new Error("no print offered")
  return documentPrint
}

const issued: IssuedDocument = {
  id: createIdFromString<"TaxDocument">("document"),
  deviceId: createIdFromString<"Device">("device"),
  content: testDocumentContent(),
  eet: { type: "none" },
}

beforeEach(() => {
  fake.hasPrinter = true
  fake.slots = []
  fake.printedTo = []
  fake.printedRows = []
  fake.toasts = []
})

test("Print is offered once this device has a printer chosen, and not before", () => {
  fake.hasPrinter = false
  fake.index = 0
  expect(usePrintDocument()).toBeNull()

  fake.hasPrinter = true
  expect(render().isPrinting).toBe(false)
})

test("Print works again after the account's image could not be read", async () => {
  fake.loadAccountImage = () =>
    Promise.reject(new Error("the account's Evolu is gone"))

  await expect(render().print(issued)).rejects.toThrow(
    "the account's Evolu is gone"
  )
  expect(render().isPrinting).toBe(false)

  fake.loadAccountImage = () => Promise.resolve([])
  await render().print(issued)

  expect(fake.printedTo).toEqual(["00:11:22:33:44:55"])
  expect(fake.toasts).toEqual(["success paymentDetail.taxDocument.printSent"])
  expect(render().isPrinting).toBe(false)
})

test("Print sends a refund's corrective document as issued, with its own number, the original's and -45,00", async () => {
  fake.loadAccountImage = () => Promise.resolve([])

  await render().print({
    ...issued,
    content: testCorrectiveDocumentContent(),
  })

  const [printed] = fake.printedRows
  expect(printed).toContain("K7QM-2027-000045")
  expect(printed).toContain("K dokladu: K7QM-2027-000042")
  expect(printed).toContain("-45,00")
  expect(fake.toasts).toEqual(["success paymentDetail.taxDocument.printSent"])
})
