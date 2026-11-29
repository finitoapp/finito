import { err, ok, type Result } from "@evolu/common"
import type { PairedPrinter } from "@payky/core/evolu/device-account"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import type {
  ReceiptPrinterFailure,
  ReceiptPrintOutcome,
} from "./receipt-printer.ts"

export interface WebBluetoothCharacteristic {
  writeValueWithResponse(value: Uint8Array): Promise<void>
}

export interface WebBluetoothService {
  getCharacteristic(characteristic: string): Promise<WebBluetoothCharacteristic>
}

export interface WebBluetoothServer {
  connect(): Promise<WebBluetoothServer>
  disconnect(): void
  getPrimaryService(service: string): Promise<WebBluetoothService>
}

export interface WebBluetoothDevice {
  readonly id: string
  readonly name?: string | undefined
  readonly gatt?: WebBluetoothServer | undefined
  readonly forget?: () => Promise<void>
  readonly watchAdvertisements?: (options: {
    readonly signal: AbortSignal
  }) => Promise<void>
  addEventListener(
    type: "advertisementreceived",
    listener: () => void,
    options: { readonly once: true }
  ): void
}

export interface WebBluetooth {
  requestDevice(options: {
    readonly filters: ReadonlyArray<{
      readonly services: ReadonlyArray<string>
    }>
  }): Promise<WebBluetoothDevice>
  getAvailability(): Promise<boolean>
  readonly getDevices?: () => Promise<ReadonlyArray<WebBluetoothDevice>>
}

const PRINT_SERVICE = "000018f0-0000-1000-8000-00805f9b34fb"
const PRINT_CHARACTERISTIC = "00002af1-0000-1000-8000-00805f9b34fb"
const CHUNK_BYTES = 180
const NO_ANSWER_AFTER_MS = 15_000
const WEB_BLUETOOTH_ADDRESS_PREFIX = "web-bluetooth:"

let printerOfThisSession: WebBluetoothDevice | null = null

const isWebBluetooth = (value: unknown): value is WebBluetooth =>
  typeof value === "object" &&
  value !== null &&
  "requestDevice" in value &&
  typeof value.requestDevice === "function" &&
  "getAvailability" in value &&
  typeof value.getAvailability === "function"

export const browserWebBluetooth = (): WebBluetooth | null => {
  const bluetooth = "bluetooth" in navigator ? navigator.bluetooth : null
  return isWebBluetooth(bluetooth) ? bluetooth : null
}

export const isWebBluetoothAvailable = (
  bluetooth: WebBluetooth
): Promise<boolean> => bluetooth.getAvailability().catch(() => false)

export const remembersWebBluetoothDevices = (
  bluetooth: WebBluetooth
): boolean => typeof bluetooth.getDevices === "function"

export const isWebBluetoothAddress = (address: string): boolean =>
  address.startsWith(WEB_BLUETOOTH_ADDRESS_PREFIX)

const addressOf = (device: WebBluetoothDevice): NonEmptyString255 =>
  NonEmptyString255(`${WEB_BLUETOOTH_ADDRESS_PREFIX}${device.id}`.slice(0, 255))

const pairedPrinterOf = (device: WebBluetoothDevice): PairedPrinter => {
  const name = device.name?.trim() ?? ""
  return {
    address: addressOf(device),
    name:
      name === "" ? addressOf(device) : NonEmptyString255(name.slice(0, 255)),
  }
}

const isPickerClosed = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  error.name === "NotFoundError"

const pickPrinter = async (
  bluetooth: WebBluetooth
): Promise<Result<WebBluetoothDevice | null, ReceiptPrinterFailure>> => {
  try {
    return ok(
      await bluetooth.requestDevice({
        filters: [{ services: [PRINT_SERVICE] }],
      })
    )
  } catch (error) {
    if (!isPickerClosed(error)) return err("unsupported")
    return (await isWebBluetoothAvailable(bluetooth))
      ? ok(null)
      : err("noAnswerOrBluetoothOff")
  }
}

const rememberedPrinters = async (
  bluetooth: WebBluetooth
): Promise<ReadonlyArray<WebBluetoothDevice>> =>
  (await bluetooth.getDevices?.()) ?? []

const forgetPrinters = async (
  devices: ReadonlyArray<WebBluetoothDevice>
): Promise<void> => {
  await Promise.all(
    devices.map((device) => device.forget?.().catch(() => undefined))
  )
}

const grantedPrinters = async (
  bluetooth: WebBluetooth
): Promise<ReadonlyArray<WebBluetoothDevice>> => [
  ...(printerOfThisSession === null ? [] : [printerOfThisSession]),
  ...(await rememberedPrinters(bluetooth)),
]

export const forgetWebBluetoothPrinters = async (
  bluetooth: WebBluetooth
): Promise<void> => {
  const granted = await grantedPrinters(bluetooth)
  printerOfThisSession = null
  await forgetPrinters(granted)
}

export const chooseWebBluetoothPrinter = async (
  bluetooth: WebBluetooth
): Promise<Result<PairedPrinter | null, ReceiptPrinterFailure>> => {
  const picked = await pickPrinter(bluetooth)
  if (!picked.ok) return picked
  const chosen = picked.value
  if (chosen === null) return ok(null)
  const others = (await grantedPrinters(bluetooth)).filter(
    (device) => device.id !== chosen.id
  )
  await forgetPrinters(others)
  printerOfThisSession = chosen
  return ok(pairedPrinterOf(chosen))
}

interface PrinterToPrintOn {
  readonly device: WebBluetoothDevice
  readonly outOfSight: boolean
}

const printerToPrintOn = async (
  bluetooth: WebBluetooth,
  address: string
): Promise<Result<PrinterToPrintOn | null, ReceiptPrinterFailure>> => {
  if (printerOfThisSession !== null)
    return ok({ device: printerOfThisSession, outOfSight: false })
  if (!remembersWebBluetoothDevices(bluetooth)) {
    const picked = await pickPrinter(bluetooth)
    if (!picked.ok) return picked
    return ok(
      picked.value === null ? null : { device: picked.value, outOfSight: false }
    )
  }
  const remembered = (await rememberedPrinters(bluetooth)).find(
    (device) => addressOf(device) === address
  )
  if (remembered === undefined) return err("accessWithdrawn")
  return ok({ device: remembered, outOfSight: true })
}

const withinNoAnswerLimit = async <T>(
  answering: Promise<T>,
  noAnswer: T
): Promise<T> => {
  let deadline: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<T>((resolve) => {
    deadline = setTimeout(() => resolve(noAnswer), NO_ANSWER_AFTER_MS)
  })
  try {
    return await Promise.race([answering, tooLate])
  } finally {
    clearTimeout(deadline)
  }
}

const firstAdvertisementOf = (
  device: WebBluetoothDevice,
  giveUp: AbortSignal
): Promise<void> =>
  new Promise((resolve, reject) => {
    if (device.watchAdvertisements === undefined) {
      resolve()
      return
    }
    device.addEventListener("advertisementreceived", () => resolve(), {
      once: true,
    })
    device.watchAdvertisements({ signal: giveUp }).catch(reject)
  })

const comesIntoSight = async (device: WebBluetoothDevice): Promise<boolean> => {
  const watching = new AbortController()
  try {
    return await withinNoAnswerLimit(
      firstAdvertisementOf(device, watching.signal).then(
        () => true,
        () => false
      ),
      false
    )
  } finally {
    watching.abort()
  }
}

const connectToPrintCharacteristic = async (
  server: WebBluetoothServer
): Promise<WebBluetoothCharacteristic | null> => {
  try {
    const connected = await server.connect()
    const service = await connected.getPrimaryService(PRINT_SERVICE)
    return await service.getCharacteristic(PRINT_CHARACTERISTIC)
  } catch {
    return null
  }
}

const connectAndWrite = async (
  server: WebBluetoothServer,
  bytes: Uint8Array
): Promise<Result<void, ReceiptPrinterFailure>> => {
  const characteristic = await connectToPrintCharacteristic(server)
  if (characteristic === null) return err("noAnswerOrBluetoothOff")
  try {
    for (let start = 0; start < bytes.length; start += CHUNK_BYTES)
      await characteristic.writeValueWithResponse(
        bytes.slice(start, start + CHUNK_BYTES)
      )
    return ok()
  } catch {
    return err("writeFailed")
  }
}

const disconnectIfItConnectsLate = (
  writing: Promise<unknown>,
  server: WebBluetoothServer
): void => {
  void writing.then(() => server.disconnect())
}

const writeInTime = async (
  server: WebBluetoothServer,
  bytes: Uint8Array
): Promise<Result<void, ReceiptPrinterFailure>> => {
  const writing = connectAndWrite(server, bytes)
  try {
    return await withinNoAnswerLimit(writing, err("noAnswerOrBluetoothOff"))
  } finally {
    server.disconnect()
    disconnectIfItConnectsLate(writing, server)
  }
}

export const printOverWebBluetooth = async (
  bluetooth: WebBluetooth,
  address: string,
  bytes: Uint8Array
): Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>> => {
  const printer = await printerToPrintOn(bluetooth, address)
  if (!printer.ok) return printer
  if (printer.value === null) return ok("pickerClosed")
  const { device, outOfSight } = printer.value
  const server = device.gatt
  if (server === undefined) return err("writeFailed")
  if (outOfSight && !(await comesIntoSight(device)))
    return err("noAnswerOrBluetoothOff")
  const written = await writeInTime(server, bytes)
  if (!written.ok) {
    printerOfThisSession = null
    return written
  }
  printerOfThisSession = device
  return ok("printed")
}
