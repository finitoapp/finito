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
import type {
  FinitoNexgoPrinterNativeModule,
  FinitoReceiptPrinterNativeModule,
} from "../platform/receipt-printer.ts"
import type {
  WebBluetooth,
  WebBluetoothCharacteristic,
  WebBluetoothDevice,
  WebBluetoothServer,
} from "../platform/receipt-printer-web-bluetooth.ts"
import type {
  WebSerial,
  WebSerialPort,
} from "../platform/receipt-printer-web-serial.ts"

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
  lastTwoPrints: z.array(z.string()),
})

type PrintLog = z.output<typeof PrintLogSchema>

const PrintLogJson = jsonCodec(PrintLogSchema)

const emptyPrintLog: PrintLog = {
  prints: 0,
  switches: 0,
  testLetters: 0,
  lastTwoPrints: [],
}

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

const recordPrint = (
  print: string,
  { isSwitch, hasTestLetters }: { isSwitch: boolean; hasTestLetters: boolean }
) => {
  const log = readE2eReceiptPrinterLog()
  kvStore.setItemSync(
    RELOAD_PROOF_PRINT_LOG_KEY,
    z.encode(PrintLogJson, {
      prints: log.prints + 1,
      switches: log.switches + (isSwitch ? 1 : 0),
      testLetters: log.testLetters + (hasTestLetters ? 1 : 0),
      lastTwoPrints: [...log.lastTwoPrints, print].slice(-2),
    })
  )
}

const record = (bytes: Uint8Array) =>
  recordPrint(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""), {
    isSwitch:
      bytes.length === goojprtLatin2Switch.length &&
      holds(bytes, Array.from(goojprtLatin2Switch)),
    hasTestLetters: testLetterBytes.some((letters) => holds(bytes, letters)),
  })

const PrintedRowsSchema = z.object({
  rows: z.array(z.object({ text: z.string().optional() })),
})

/** The rows' text, one line each; an image or a separator prints none. */
const recordBuiltInPrint = (rowsJson: string) => {
  const text = z
    .decode(jsonCodec(PrintedRowsSchema), rowsJson)
    .rows.flatMap((row) => (row.text === undefined ? [] : [row.text]))
    .join("\n")
  recordPrint(text, {
    isSwitch: false,
    hasTestLetters: text.includes(CZECH_AND_SLOVAK_CAPITALS),
  })
}

const PRINT_RASTER = "\x1dv0"

export interface PrintedImage {
  readonly raster: string
  readonly before: string
  readonly after: string
}

export const imageOfPrint = (print: string): PrintedImage | null => {
  const start = print.indexOf(PRINT_RASTER)
  if (start === -1) {
    return null
  }
  let end = start
  while (print.startsWith(PRINT_RASTER, end)) {
    const rowBytes = print.charCodeAt(end + 4) + print.charCodeAt(end + 5) * 256
    const rows = print.charCodeAt(end + 6) + print.charCodeAt(end + 7) * 256
    end += 8 + rowBytes * rows
  }
  return {
    raster: print.slice(start, end),
    before: print.slice(0, start),
    after: print.slice(end),
  }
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

export const createE2eWebSerial = (): WebSerial => {
  const granted = new Set<WebSerialPort>()
  let writable: WritableStream<Uint8Array> | null = null
  const port: WebSerialPort = {
    get writable() {
      return writable
    },
    open: () => {
      writable = new WritableStream({ write: (chunk) => record(chunk) })
      return Promise.resolve()
    },
    close: () => {
      writable = null
      return Promise.resolve()
    },
    forget: () => {
      granted.delete(port)
      return Promise.resolve()
    },
  }
  return {
    requestPort: () => {
      granted.add(port)
      return Promise.resolve(port)
    },
    getPorts: () => Promise.resolve([...granted]),
  }
}

export const setE2eWebSerial = (on: boolean): void => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  if (on)
    Object.defineProperty(navigator, "serial", {
      configurable: true,
      value: createE2eWebSerial(),
    })
  else Reflect.deleteProperty(navigator, "serial")
  kvStore.removeItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
}

export const e2eWebBluetoothModes = ["on", "remembers", "no-answer"] as const

export type E2eWebBluetoothMode = (typeof e2eWebBluetoothModes)[number]

export const createE2eWebBluetooth = (
  mode: E2eWebBluetoothMode
): WebBluetooth => {
  let granted = false
  let received: Array<number> = []
  const characteristic: WebBluetoothCharacteristic = {
    writeValueWithResponse: (value) => {
      received.push(...value)
      return Promise.resolve()
    },
  }
  const server: WebBluetoothServer = {
    connect: () =>
      mode === "no-answer"
        ? Promise.reject(new DOMException("Connection failed", "NetworkError"))
        : Promise.resolve(server),
    disconnect: () => {
      if (received.length > 0) record(Uint8Array.from(received))
      received = []
    },
    getPrimaryService: () =>
      Promise.resolve({
        getCharacteristic: () => Promise.resolve(characteristic),
      }),
  }
  const printer: WebBluetoothDevice = {
    id: "e2e-printer",
    name: e2eReceiptPrinterDevices[0].name,
    gatt: server,
    forget: () => {
      granted = false
      return Promise.resolve()
    },
    addEventListener: () => {},
  }
  return {
    requestDevice: () => {
      granted = true
      return Promise.resolve(printer)
    },
    getAvailability: () => Promise.resolve(true),
    ...(mode === "remembers"
      ? { getDevices: () => Promise.resolve(granted ? [printer] : []) }
      : {}),
  }
}

export const setE2eWebBluetooth = (mode: E2eWebBluetoothMode | "off"): void => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  Object.defineProperty(navigator, "bluetooth", {
    configurable: true,
    value: mode === "off" ? undefined : createE2eWebBluetooth(mode),
  })
  kvStore.removeItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
}

const createE2eBuiltInPrinterModule = (): FinitoNexgoPrinterNativeModule => ({
  isAvailable: () => true,
  print: (rowsJson) => {
    recordBuiltInPrint(rowsJson)
    return Promise.resolve(null)
  },
})

let builtInPrinter: FinitoNexgoPrinterNativeModule | null = null
const builtInPrinterListeners = new Set<
  (module: FinitoNexgoPrinterNativeModule | null) => void
>()

/**
 * `fake?builtInPrinter=on` makes this device a NEXGO terminal with a printer
 * of its own (receipt-printer/0007); `off` takes it away again.
 */
export const setE2eBuiltInPrinter = (on: boolean): void => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  builtInPrinter = on ? createE2eBuiltInPrinterModule() : null
  kvStore.removeItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
  for (const listener of builtInPrinterListeners) listener(builtInPrinter)
}

export const onE2eBuiltInPrinterChange = (
  listener: (module: FinitoNexgoPrinterNativeModule | null) => void
): void => {
  builtInPrinterListeners.add(listener)
  listener(builtInPrinter)
}

let activeScenario: E2eReceiptPrinterScenario = "paired"
let activeModule: FinitoReceiptPrinterNativeModule | null = null
const listeners = new Set<
  (module: FinitoReceiptPrinterNativeModule | null) => void
>()

const pairedDevicesQueryKey = ["receiptPrinterDevices"] as const

export const setE2eReceiptPrinterScenario = (
  scenario: E2eReceiptPrinterScenario | null,
  log: "clear" | "keep" = "clear"
): void => {
  if (!nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  if (scenario === null) {
    activeModule = null
  } else {
    activeScenario = scenario
    activeModule ??= createE2eReceiptPrinterModule(() => activeScenario)
  }
  if (log === "clear") {
    kvStore.removeItemSync(RELOAD_PROOF_PRINT_LOG_KEY)
  }
  for (const listener of listeners) listener(activeModule)
  void queryClient.invalidateQueries({ queryKey: pairedDevicesQueryKey })
}

export const onE2eReceiptPrinterChange = (
  listener: (module: FinitoReceiptPrinterNativeModule | null) => void
): void => {
  listeners.add(listener)
  listener(activeModule)
}
