import { err, ok, type Result } from "@evolu/common"
import type { PairedPrinter } from "@payky/core/evolu/device-account"
import {
  NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { requireOptionalNativeModule } from "expo"
import { Linking } from "react-native"
import { z } from "zod"
import { onE2eReceiptPrinterChange } from "../e2e/e2e-receipt-printer.ts"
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

export const receiptPrinterFailures = [
  "unsupported",
  "bluetoothOff",
  "permissionDenied",
  "notPaired",
  "noAnswer",
  "writeFailed",
  "noAnswerOrBluetoothOff",
  "accessWithdrawn",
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
  receiptPrinterChoice() !== null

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

const printOverNativeModule = async (
  module: FinitoReceiptPrinterNativeModule,
  address: string,
  bytes: Uint8Array
): Promise<Result<void, ReceiptPrinterFailure>> => {
  if (!(await mayUseBluetooth(module))) return err("permissionDenied")
  try {
    await module.print(address, btoa(String.fromCharCode(...bytes)))
    return ok()
  } catch (error) {
    return err(receiptPrinterFailureOf(error))
  }
}

const printed = (
  result: Result<void, ReceiptPrinterFailure>
): Result<ReceiptPrintOutcome, ReceiptPrinterFailure> =>
  result.ok ? ok("printed") : result

export const printOnReceiptPrinter = async (
  address: string,
  bytes: Uint8Array
): Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>> => {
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

export const openBluetoothSettings = (): void =>
  receiptPrinter?.openBluetoothSettings()

export const openAppSettings = (): Promise<void> => Linking.openSettings()
