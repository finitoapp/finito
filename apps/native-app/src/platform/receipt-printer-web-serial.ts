import { err, ok, type Result } from "@evolu/common"
import type { PairedPrinter } from "@payky/core/evolu/device-account"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import type { ReceiptPrinterFailure } from "./receipt-printer.ts"

export interface WebSerialPort {
  readonly writable: WritableStream<Uint8Array> | null
  open(options: { readonly baudRate: number }): Promise<void>
  close(): Promise<void>
  forget(): Promise<void>
}

export interface WebSerial {
  requestPort(options: {
    readonly filters: ReadonlyArray<{
      readonly bluetoothServiceClassId: string
    }>
  }): Promise<WebSerialPort>
  getPorts(): Promise<ReadonlyArray<WebSerialPort>>
}

const SERIAL_PORT_PROFILE = "00001101-0000-1000-8000-00805f9b34fb"
const BAUD_RATE = 9600
const NO_ANSWER_AFTER_MS = 15_000
const OPEN_AGAIN_AFTER_MS = 500
const DRAIN_BASE_MS = 500
const DRAIN_BYTES_PER_MS = 10

export const browserPrinterMarker: PairedPrinter = {
  address: NonEmptyString255("web-serial"),
  name: NonEmptyString255("web-serial"),
}

const isWebSerial = (value: unknown): value is WebSerial =>
  typeof value === "object" &&
  value !== null &&
  "requestPort" in value &&
  typeof value.requestPort === "function" &&
  "getPorts" in value &&
  typeof value.getPorts === "function"

export const browserWebSerial = (): WebSerial | null => {
  const serial = "serial" in navigator ? navigator.serial : null
  return isWebSerial(serial) ? serial : null
}

const isPickerClosed = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  error.name === "NotFoundError"

const pickPort = async (
  serial: WebSerial
): Promise<Result<WebSerialPort | null, ReceiptPrinterFailure>> => {
  try {
    return ok(
      await serial.requestPort({
        filters: [{ bluetoothServiceClassId: SERIAL_PORT_PROFILE }],
      })
    )
  } catch (error) {
    return isPickerClosed(error) ? ok(null) : err("unsupported")
  }
}

export const chooseWebSerialPrinter = async (
  serial: WebSerial
): Promise<Result<PairedPrinter | null, ReceiptPrinterFailure>> => {
  const picked = await pickPort(serial)
  if (!picked.ok) return picked
  const chosen = picked.value
  if (chosen === null) return ok(null)
  const others = (await serial.getPorts()).filter((port) => port !== chosen)
  await Promise.all(others.map((port) => port.forget()))
  return ok(browserPrinterMarker)
}

export const forgetWebSerialPorts = async (
  serial: WebSerial
): Promise<void> => {
  await Promise.all((await serial.getPorts()).map((port) => port.forget()))
}

const opens = async (port: WebSerialPort): Promise<boolean> => {
  try {
    await port.open({ baudRate: BAUD_RATE })
    return true
  } catch {
    return false
  }
}

const opensBefore = async (
  port: WebSerialPort,
  deadline: number
): Promise<boolean> => {
  while (Date.now() < deadline) {
    if (await opens(port)) return true
    await new Promise((resolve) => setTimeout(resolve, OPEN_AGAIN_AFTER_MS))
  }
  return false
}

const closeIfItOpensLate = async (
  opening: Promise<boolean>,
  port: WebSerialPort
): Promise<void> => {
  if (await opening) await port.close().catch(() => undefined)
}

const opensInTime = async (port: WebSerialPort): Promise<boolean> => {
  let deadline: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<false>((resolve) => {
    deadline = setTimeout(() => resolve(false), NO_ANSWER_AFTER_MS)
  })
  const opening = opensBefore(port, Date.now() + NO_ANSWER_AFTER_MS)
  const opened = await Promise.race([opening, tooLate])
  clearTimeout(deadline)
  if (!opened) void closeIfItOpensLate(opening, port)
  return opened
}

const waitForDrain = (bytes: Uint8Array): Promise<void> =>
  new Promise((resolve) =>
    setTimeout(resolve, DRAIN_BASE_MS + bytes.length / DRAIN_BYTES_PER_MS)
  )

export const printOverWebSerial = async (
  serial: WebSerial,
  bytes: Uint8Array
): Promise<Result<void, ReceiptPrinterFailure>> => {
  const [port] = await serial.getPorts()
  if (port === undefined) return err("accessWithdrawn")
  if (!(await opensInTime(port))) return err("noAnswerOrBluetoothOff")
  const writer = port.writable?.getWriter()
  try {
    if (writer === undefined) return err("writeFailed")
    await writer.write(bytes)
    await writer.close()
    await waitForDrain(bytes)
    return ok()
  } catch {
    return err("writeFailed")
  } finally {
    writer?.releaseLock()
    await port.close().catch(() => undefined)
  }
}
