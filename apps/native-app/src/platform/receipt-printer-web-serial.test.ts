import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import {
  browserPrinterMarker,
  browserWebSerial,
  chooseWebSerialPrinter,
  printOverWebSerial,
  type WebSerial,
  type WebSerialPort,
} from "./receipt-printer-web-serial.ts"

const fakePort = ({
  open = () => Promise.resolve(),
  write = () => {},
}: {
  readonly open?: () => Promise<void>
  readonly write?: () => void
} = {}) => {
  const written: Array<Uint8Array> = []
  const state = { opened: false }
  let writable: WritableStream<Uint8Array> | null = null
  const port = {
    get writable() {
      return writable
    },
    open: vi.fn(async () => {
      await open()
      state.opened = true
      writable = new WritableStream({
        write: (chunk) => {
          write()
          written.push(chunk)
        },
      })
    }),
    close: vi.fn(() => {
      state.opened = false
      writable = null
      return Promise.resolve()
    }),
    forget: vi.fn(() => Promise.resolve()),
  } satisfies WebSerialPort
  return { port, written, state }
}

const fakeSerial = (
  granted: ReadonlyArray<WebSerialPort>,
  pick: () => Promise<WebSerialPort> = () => Promise.reject(new Error("none"))
) =>
  ({
    requestPort: vi.fn(pick),
    getPorts: vi.fn(() => Promise.resolve(granted)),
  }) satisfies WebSerial

describe("browserWebSerial", () => {
  test("finds none where the browser has no serial ports", () => {
    expect(browserWebSerial()).toBeNull()
  })
})

describe("chooseWebSerialPrinter", () => {
  test("asks the picker for a serial port profile device", async () => {
    const chosen = fakePort().port
    const serial = fakeSerial([chosen], () => Promise.resolve(chosen))
    await chooseWebSerialPrinter(serial)
    expect(serial.requestPort).toHaveBeenCalledWith({
      filters: [
        { bluetoothServiceClassId: "00001101-0000-1000-8000-00805f9b34fb" },
      ],
    })
  })

  test("keeps the chosen port and forgets every other one", async () => {
    const earlier = fakePort().port
    const chosen = fakePort().port
    const serial = fakeSerial([earlier, chosen], () => Promise.resolve(chosen))
    expect(await chooseWebSerialPrinter(serial)).toEqual({
      ok: true,
      value: browserPrinterMarker,
    })
    expect(earlier.forget).toHaveBeenCalledOnce()
    expect(chosen.forget).not.toHaveBeenCalled()
  })

  test("changes nothing when staff closes the picker", async () => {
    const earlier = fakePort().port
    const serial = fakeSerial([earlier], () =>
      Promise.reject(new DOMException("No port selected", "NotFoundError"))
    )
    expect(await chooseWebSerialPrinter(serial)).toEqual({
      ok: true,
      value: null,
    })
    expect(earlier.forget).not.toHaveBeenCalled()
  })

  test("reads any other picker failure as unsupported", async () => {
    const serial = fakeSerial([], () =>
      Promise.reject(new DOMException("Blocked", "SecurityError"))
    )
    expect(await chooseWebSerialPrinter(serial)).toEqual({
      ok: false,
      error: "unsupported",
    })
  })
})

describe("printOverWebSerial", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const settled = async <T>(printing: Promise<T>): Promise<T> => {
    await vi.runAllTimersAsync()
    return printing
  }

  test("writes exactly the bytes given and closes the port", async () => {
    const { port, written, state } = fakePort()
    const bytes = Uint8Array.of(0x1b, 0x40, 0xe8, 0x0a)
    expect(
      await settled(printOverWebSerial(fakeSerial([port]), bytes))
    ).toEqual({ ok: true, value: undefined })
    expect(port.open).toHaveBeenCalledWith({ baudRate: 9600 })
    expect(written).toEqual([bytes])
    expect(state.opened).toBe(false)
  })

  test("says access was withdrawn when no port is granted", async () => {
    expect(
      await settled(printOverWebSerial(fakeSerial([]), Uint8Array.of(0x0a)))
    ).toEqual({ ok: false, error: "accessWithdrawn" })
  })

  test("says the printer or Bluetooth did not answer when the port never opens", async () => {
    const { port } = fakePort({
      open: () =>
        Promise.reject(new DOMException("Failed to open", "NetworkError")),
    })
    expect(
      await settled(printOverWebSerial(fakeSerial([port]), Uint8Array.of(0x0a)))
    ).toEqual({ ok: false, error: "noAnswerOrBluetoothOff" })
    expect(port.open.mock.calls.length).toBeGreaterThan(1)
  })

  test("opens the port again when it refuses right after the print before", async () => {
    let tries = 0
    const { port, written } = fakePort({
      open: () => {
        tries += 1
        return tries === 1
          ? Promise.reject(new DOMException("Failed to open", "NetworkError"))
          : Promise.resolve()
      },
    })
    expect(
      await settled(printOverWebSerial(fakeSerial([port]), Uint8Array.of(0x0a)))
    ).toEqual({ ok: true, value: undefined })
    expect(port.open).toHaveBeenCalledTimes(2)
    expect(written).toEqual([Uint8Array.of(0x0a)])
  })

  test("gives up after 15 seconds and closes a port that opens later", async () => {
    let openLate = () => {}
    const { port, state } = fakePort({
      open: () =>
        new Promise<void>((resolve) => {
          openLate = resolve
        }),
    })
    const printing = printOverWebSerial(fakeSerial([port]), Uint8Array.of(0x0a))
    await vi.advanceTimersByTimeAsync(14_999)
    expect(port.close).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(await printing).toEqual({
      ok: false,
      error: "noAnswerOrBluetoothOff",
    })
    openLate()
    await vi.runAllTimersAsync()
    expect(port.close).toHaveBeenCalledOnce()
    expect(state.opened).toBe(false)
  })

  test("says the write failed and still closes the port", async () => {
    const { port, state } = fakePort({
      write: () => {
        throw new Error("gone")
      },
    })
    expect(
      await settled(printOverWebSerial(fakeSerial([port]), Uint8Array.of(0x0a)))
    ).toEqual({ ok: false, error: "writeFailed" })
    expect(state.opened).toBe(false)
  })
})
