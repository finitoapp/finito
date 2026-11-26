import {
  toPrinterBytes,
  toPrinterText,
} from "@payky/core/integrations/escpos/escpos-charsets"
import { goojprtLatin2Switch } from "@payky/core/integrations/escpos/escpos-encoder"
import { CZECH_AND_SLOVAK_CAPITALS } from "@payky/core/integrations/escpos/receipt-printer-test-page"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
import { nativeEnv } from "../core/native-env.ts"
import { queryClient } from "../core/query-client.ts"
import { kvStore } from "../platform/kv-store.ts"
import type { FinitoReceiptPrinterNativeModule } from "../platform/receipt-printer.ts"

export const e2eReceiptPrinterScenarios = [
  "paired",
  "none-paired",
  "no-answer",
  "bluetooth-off",
  "permission-denied",
  "not-paired",
] as const

export type E2eReceiptPrinterScenario =
  (typeof e2eReceiptPrinterScenarios)[number]

export const e2eReceiptPrinterDevices = [
  { name: "MPT-II", address: "00:11:22:33:44:55", isPrinter: true },
  { name: "Headphones", address: "00:11:22:33:44:66", isPrinter: false },
] as const

const RELOAD_PROOF_PRINT_LOG_KEY = "e2e-receipt-printer-log"

const PrintLogSchema = z.object({
  prints: z.number(),
  switches: z.number(),
  testLetters: z.number(),
})

type PrintLog = z.output<typeof PrintLogSchema>

const PrintLogJson = jsonCodec(PrintLogSchema)

const emptyPrintLog: PrintLog = { prints: 0, switches: 0, testLetters: 0 }

export const readE2eReceiptPrinterLog = (): PrintLog => {
  const stored = kvStore.getItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
  if (stored === null) return emptyPrintLog
  const parsed = z.safeDecode(PrintLogJson, stored)
  return parsed.success ? parsed.data : emptyPrintLog
}

const holds = (haystack: Uint8Array, needle: ReadonlyArray<number>) =>
  haystack.some((_, start) =>
    needle.every((byte, offset) => haystack[start + offset] === byte)
  )

const testLetterBytes = (["windows-1250", "cp852"] as const).map((charset) =>
  toPrinterBytes(toPrinterText(CZECH_AND_SLOVAK_CAPITALS, charset), charset)
)

const record = (bytes: Uint8Array) => {
  const log = readE2eReceiptPrinterLog()
  const isSwitch =
    bytes.length === goojprtLatin2Switch.length &&
    holds(bytes, Array.from(goojprtLatin2Switch))
  kvStore.setItemSync(
    RELOAD_PROOF_PRINT_LOG_KEY,
    z.encode(PrintLogJson, {
      prints: log.prints + 1,
      switches: log.switches + (isSwitch ? 1 : 0),
      testLetters:
        log.testLetters +
        (testLetterBytes.some((letters) => holds(bytes, letters)) ? 1 : 0),
    })
  )
}

const rejection = (code: string): Error =>
  Object.assign(new Error(code), { code })

const printRejections = {
  paired: null,
  "none-paired": null,
  "permission-denied": null,
  "no-answer": "NO_ANSWER",
  "bluetooth-off": "BLUETOOTH_OFF",
  "not-paired": "NOT_PAIRED",
} satisfies Record<E2eReceiptPrinterScenario, string | null>

export const createE2eReceiptPrinterModule = (
  scenario: () => E2eReceiptPrinterScenario
): FinitoReceiptPrinterNativeModule => ({
  requestPermission: () =>
    Promise.resolve({ granted: scenario() !== "permission-denied" }),
  listPairedDevices: () => {
    const current = scenario()
    if (current === "bluetooth-off") throw rejection("BLUETOOTH_OFF")
    return current === "none-paired" ? [] : e2eReceiptPrinterDevices
  },
  print: (_address, base64) => {
    const code = printRejections[scenario()]
    if (code !== null) return Promise.reject(rejection(code))
    record(Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)))
    return Promise.resolve(null)
  },
  openBluetoothSettings: () => {},
  addListener: () => ({ remove: () => {} }),
})

let activeScenario: E2eReceiptPrinterScenario = "paired"
let activeModule: FinitoReceiptPrinterNativeModule | null = null
const listeners = new Set<
  (module: FinitoReceiptPrinterNativeModule | null) => void
>()

const pairedDevicesQueryKey = ["receiptPrinterDevices"] as const

export const setE2eReceiptPrinterScenario = (
  scenario: E2eReceiptPrinterScenario | null
): void => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  if (scenario === null) {
    activeModule = null
  } else {
    activeScenario = scenario
    activeModule ??= createE2eReceiptPrinterModule(() => activeScenario)
  }
  kvStore.removeItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
  for (const listener of listeners) listener(activeModule)
  void queryClient.invalidateQueries({ queryKey: pairedDevicesQueryKey })
}

export const onE2eReceiptPrinterChange = (
  listener: (module: FinitoReceiptPrinterNativeModule | null) => void
): void => {
  listeners.add(listener)
  listener(activeModule)
}
