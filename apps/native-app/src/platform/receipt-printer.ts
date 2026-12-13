import { err, ok, type Result } from "@evolu/common"
import type {
  PairedPrinter,
  ReceiptPrinter,
} from "@payky/core/evolu/device-account"
import { defaultReceiptPrinterCharset } from "@payky/core/integrations/escpos/escpos-charsets"
import {
  encodePrint,
  type PrintSection,
  wrapPrintLine,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import {
  NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { requireOptionalNativeModule } from "expo"
import { Linking } from "react-native"
import { z } from "zod"
import {
  onE2eBuiltInPrinterChange,
  onE2eReceiptPrinterChange,
} from "../e2e/e2e-receipt-printer.ts"
import {
  browserWebBluetooth,
  chooseWebBluetoothPrinter,
  forgetWebBluetoothPrinters,
  isWebBluetoothAddress,
  isWebBluetoothAvailable,
  printOverWebBluetooth,
  remembersWebBluetoothDevices,
} from "./receipt-printer-web-bluetooth.ts"
import {
  browserWebSerial,
  chooseWebSerialPrinter,
  forgetWebSerialPorts,
  printOverWebSerial,
} from "./receipt-printer-web-serial.ts"

export interface FinitoReceiptPrinterNativeModule {
  requestPermission(): Promise<unknown>
  listPairedDevices(): unknown
  print(address: string, base64: string): Promise<unknown>
  openBluetoothSettings(): void
  addListener(
    eventName: "onPairedDevicesChange",
    listener: () => void
  ): { remove(): void }
}

/**
 * The NEXGO N92's own printer (`modules/finito-nexgo-printer`,
 * receipt-printer/0007). It renders the text itself, so it takes print rows
 * rather than ESC/POS bytes.
 */
export interface FinitoNexgoPrinterNativeModule {
  isAvailable(): boolean
  print(rowsJson: string): Promise<unknown>
}

export const receiptPrinterFailures = [
  "unsupported",
  "bluetoothOff",
  "permissionDenied",
  "notPaired",
  "noAnswer",
  "writeFailed",
  "noAnswerOrBluetoothOff",
  "accessWithdrawn",
  "outOfPaper",
  "overheated",
  "busy",
] as const

export type ReceiptPrinterFailure = (typeof receiptPrinterFailures)[number]

export type ReceiptPrintOutcome = "printed" | "pickerClosed"

export interface PairedDevice extends PairedPrinter {
  readonly isPrinter: boolean
}

const failuresByNativeCode: Readonly<Record<string, ReceiptPrinterFailure>> = {
  BLUETOOTH_OFF: "bluetoothOff",
  PERMISSION_DENIED: "permissionDenied",
  NOT_PAIRED: "notPaired",
  NO_ANSWER: "noAnswer",
  WRITE_FAILED: "writeFailed",
  UNSUPPORTED: "unsupported",
  OUT_OF_PAPER: "outOfPaper",
  OVERHEATED: "overheated",
  BUSY: "busy",
}

export const receiptPrinterFailureOf = (
  error: unknown
): ReceiptPrinterFailure =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  typeof error.code === "string"
    ? (failuresByNativeCode[error.code] ?? "writeFailed")
    : "writeFailed"

const PermissionResponseSchema = z.object({ granted: z.boolean() })

const PairedDevicesSchema = z.array(
  z
    .object({
      name: z.string(),
      address: NonEmptyString255Schema,
      isPrinter: z.boolean(),
    })
    .transform(({ name, address, isPrinter }) => ({
      address,
      name:
        name.trim() === "" ? address : NonEmptyString255(name.slice(0, 255)),
      isPrinter,
    }))
)

const nativeReceiptPrinter =
  requireOptionalNativeModule<FinitoReceiptPrinterNativeModule>(
    "FinitoReceiptPrinter"
  )

let receiptPrinter = nativeReceiptPrinter
onE2eReceiptPrinterChange((fake) => {
  receiptPrinter = fake ?? nativeReceiptPrinter
})

const nativeNexgoPrinter =
  requireOptionalNativeModule<FinitoNexgoPrinterNativeModule>(
    "FinitoNexgoPrinter"
  )

let nexgoPrinter = nativeNexgoPrinter
let builtInPrinterAvailable: boolean | null = null
onE2eBuiltInPrinterChange((fake) => {
  nexgoPrinter = fake ?? nativeNexgoPrinter
  builtInPrinterAvailable = null
})

/** Asks the module once; the answer holds for the app's lifetime. */
export const isBuiltInPrinterAvailable = (): boolean => {
  builtInPrinterAvailable ??= nexgoPrinter?.isAvailable() ?? false
  return builtInPrinterAvailable
}

export const BUILT_IN_PRINTER_ADDRESS = NonEmptyString255("nexgo:built-in")

export const isBuiltInPrinterAddress = (address: string): boolean =>
  address === BUILT_IN_PRINTER_ADDRESS

/**
 * The printer this device prints on: the one staff chose, or, on a device
 * with a printer of its own, that one while nothing is chosen. Nothing is
 * written for it (receipt-printer/0007).
 */
export const withBuiltInPrinter = (
  stored: ReceiptPrinter | null,
  builtInName: NonEmptyString255
): ReceiptPrinter | null =>
  stored === null && isBuiltInPrinterAvailable()
    ? {
        address: BUILT_IN_PRINTER_ADDRESS,
        name: builtInName,
        charset: defaultReceiptPrinterCharset,
      }
    : stored

export type ReceiptPrinterChoice = "pairedDevices" | "browserPicker"

export type BrowserPrinterWay = "serialPort" | "bluetoothLe"

const browserOffersBluetoothLe = async (): Promise<boolean> => {
  const bluetooth = browserWebBluetooth()
  return bluetooth !== null && (await isWebBluetoothAvailable(bluetooth))
}

export const browserPrinterWays = async (): Promise<
  ReadonlyArray<BrowserPrinterWay>
> => {
  const offers = {
    serialPort: browserWebSerial() !== null,
    bluetoothLe: await browserOffersBluetoothLe(),
  } satisfies Record<BrowserPrinterWay, boolean>
  return (["bluetoothLe", "serialPort"] as const).filter((way) => offers[way])
}

export const browserPrinterWayOf = (address: string): BrowserPrinterWay =>
  isWebBluetoothAddress(address) ? "bluetoothLe" : "serialPort"

export const browserForgetsBluetoothLePrinters = (): boolean => {
  const bluetooth = browserWebBluetooth()
  return bluetooth !== null && !remembersWebBluetoothDevices(bluetooth)
}

export const receiptPrinterChoice = (): ReceiptPrinterChoice | null => {
  if (receiptPrinter !== null) return "pairedDevices"
  return browserWebSerial() === null && browserWebBluetooth() === null
    ? null
    : "browserPicker"
}

export const isReceiptPrinterSupported = (): boolean =>
  isBuiltInPrinterAvailable() || receiptPrinterChoice() !== null

const mayUseBluetooth = async (
  module: FinitoReceiptPrinterNativeModule
): Promise<boolean> => {
  const response = PermissionResponseSchema.safeParse(
    await module.requestPermission()
  )
  return response.success && response.data.granted
}

export const listPairedDevices = async (): Promise<
  Result<ReadonlyArray<PairedDevice>, ReceiptPrinterFailure>
> => {
  const module = receiptPrinter
  if (module === null) return err("unsupported")
  if (!(await mayUseBluetooth(module))) return err("permissionDenied")
  try {
    return ok(PairedDevicesSchema.parse(module.listPairedDevices()))
  } catch (error) {
    return err(receiptPrinterFailureOf(error))
  }
}

export const onPairedDevicesChange = (listener: () => void): (() => void) => {
  const subscription = receiptPrinter?.addListener(
    "onPairedDevicesChange",
    listener
  )
  return () => subscription?.remove()
}

const chooseOverSerialPort = async (): Promise<
  Result<PairedPrinter | null, ReceiptPrinterFailure>
> => {
  const serial = browserWebSerial()
  if (serial === null) return err("unsupported")
  const chosen = await chooseWebSerialPrinter(serial)
  const bluetooth = browserWebBluetooth()
  if (chosen.ok && chosen.value !== null && bluetooth !== null)
    await forgetWebBluetoothPrinters(bluetooth)
  return chosen
}

const chooseOverBluetoothLe = async (): Promise<
  Result<PairedPrinter | null, ReceiptPrinterFailure>
> => {
  const bluetooth = browserWebBluetooth()
  if (bluetooth === null) return err("unsupported")
  const chosen = await chooseWebBluetoothPrinter(bluetooth)
  const serial = browserWebSerial()
  if (chosen.ok && chosen.value !== null && serial !== null)
    await forgetWebSerialPorts(serial)
  return chosen
}

const chooseOverWay = {
  serialPort: chooseOverSerialPort,
  bluetoothLe: chooseOverBluetoothLe,
} satisfies Record<
  BrowserPrinterWay,
  () => Promise<Result<PairedPrinter | null, ReceiptPrinterFailure>>
>

export const choosePrinterInBrowser = (
  way: BrowserPrinterWay
): Promise<Result<PairedPrinter | null, ReceiptPrinterFailure>> =>
  chooseOverWay[way]()

const toBase64 = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))

const builtInPrinterRows = (row: PrintRow): ReadonlyArray<unknown> => {
  if (row.type === "separator") return [row]
  if (row.type === "image") {
    const { width, height, dots } = row.raster
    return [{ type: "image", width, height, dots: toBase64(dots) }]
  }
  return wrapPrintLine(row.text).map((text) => ({ ...row, text }))
}

/**
 * The rows the built-in printer takes, every section's in turn: it draws
 * Unicode itself, so the characters chosen for a section do not apply. Text
 * is wrapped at 32 columns, as `encodePrint` wraps it for a Bluetooth printer.
 */
export const builtInPrinterRowsJson = (
  sections: ReadonlyArray<PrintSection>
): string =>
  JSON.stringify({
    rows: sections.flatMap((section) =>
      section.rows.flatMap(builtInPrinterRows)
    ),
  })

const printOnBuiltInPrinter = async (
  sections: ReadonlyArray<PrintSection>
): Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>> => {
  const module = nexgoPrinter
  if (module === null || !isBuiltInPrinterAvailable()) return err("unsupported")
  try {
    await module.print(builtInPrinterRowsJson(sections))
    return ok("printed")
  } catch (error) {
    return err(receiptPrinterFailureOf(error))
  }
}

const printOverNativeModule = async (
  module: FinitoReceiptPrinterNativeModule,
  address: string,
  bytes: Uint8Array
): Promise<Result<void, ReceiptPrinterFailure>> => {
  if (!(await mayUseBluetooth(module))) return err("permissionDenied")
  try {
    await module.print(address, toBase64(bytes))
    return ok()
  } catch (error) {
    return err(receiptPrinterFailureOf(error))
  }
}

const printed = (
  result: Result<void, ReceiptPrinterFailure>
): Result<ReceiptPrintOutcome, ReceiptPrinterFailure> =>
  result.ok ? ok("printed") : result

/**
 * Sends ESC/POS bytes as they are, for a command no print row spells (the
 * Goojprt switch). A built-in printer takes no bytes.
 */
export const sendBytesToReceiptPrinter = async (
  address: string,
  bytes: Uint8Array
): Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>> => {
  if (isBuiltInPrinterAddress(address)) return err("unsupported")
  const module = receiptPrinter
  if (module !== null)
    return printed(await printOverNativeModule(module, address, bytes))
  if (isWebBluetoothAddress(address)) {
    const bluetooth = browserWebBluetooth()
    return bluetooth === null
      ? err("unsupported")
      : printOverWebBluetooth(bluetooth, address, bytes)
  }
  const serial = browserWebSerial()
  return serial === null
    ? err("unsupported")
    : printed(await printOverWebSerial(serial, bytes))
}

export const printOnReceiptPrinter = (
  address: string,
  sections: ReadonlyArray<PrintSection>
): Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>> =>
  isBuiltInPrinterAddress(address)
    ? printOnBuiltInPrinter(sections)
    : sendBytesToReceiptPrinter(address, encodePrint(sections))

export const openBluetoothSettings = (): void =>
  receiptPrinter?.openBluetoothSettings()

export const openAppSettings = (): Promise<void> => Linking.openSettings()
