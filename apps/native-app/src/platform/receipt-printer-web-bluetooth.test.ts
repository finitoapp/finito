import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import type {
  WebBluetooth,
  WebBluetoothDevice,
  WebBluetoothServer,
} from "./receipt-printer-web-bluetooth.ts"

const PRINT_SERVICE = "000018f0-0000-1000-8000-00805f9b34fb"
const PRINT_CHARACTERISTIC = "00002af1-0000-1000-8000-00805f9b34fb"

const freshModule = async () => {
  vi.resetModules()
  return import("./receipt-printer-web-bluetooth.ts")
}

const fakePrinter = ({
  id = "printer-1",
  name = "MPT-II",
  connect = () => Promise.resolve(),
  write = () => Promise.resolve(),
  advertises = true,
}: {
  readonly id?: string
  readonly name?: string
  readonly connect?: () => Promise<void>
  readonly write?: () => Promise<void>
  readonly advertises?: boolean
} = {}) => {
  const advertisementListeners: Array<() => void> = []
  const air = { advertises }
  const written: Array<Uint8Array> = []
  const characteristic = {
    writeValueWithResponse: vi.fn(async (value: Uint8Array) => {
      await write()
      written.push(value)
    }),
  }
  const service = {
    getCharacteristic: vi.fn(() => Promise.resolve(characteristic)),
  }
  const server: WebBluetoothServer = {
    connect: vi.fn(async () => {
      await connect()
      return server
    }),
    disconnect: vi.fn(),
    getPrimaryService: vi.fn(() => Promise.resolve(service)),
  }
  const device = {
    id,
    name,
    gatt: server,
    forget: vi.fn(() => Promise.resolve()),
    watchAdvertisements: vi.fn(() => {
      if (air.advertises)
        queueMicrotask(() => {
          for (const listener of advertisementListeners.splice(0)) listener()
        })
      return Promise.resolve()
    }),
    addEventListener: vi.fn(
      (_type: "advertisementreceived", listener: () => void) => {
        advertisementListeners.push(listener)
      }
    ),
  } satisfies WebBluetoothDevice
  return { device, server, service, written, air }
}

const pickerClosed = () =>
  Promise.reject(
    new DOMException(
      "User cancelled the requestDevice() chooser.",
      "NotFoundError"
    )
  )

const fakeBluetooth = ({
  pick = pickerClosed,
  remembered,
  available = true,
}: {
  readonly pick?: () => Promise<WebBluetoothDevice>
  readonly remembered?: ReadonlyArray<WebBluetoothDevice>
  readonly available?: boolean
}) =>
  ({
    requestDevice: vi.fn(pick),
    getAvailability: vi.fn(() => Promise.resolve(available)),
    ...(remembered === undefined
      ? {}
      : { getDevices: vi.fn(() => Promise.resolve(remembered)) }),
  }) satisfies WebBluetooth

describe("chooseWebBluetoothPrinter", () => {
  test("asks the picker for printers with the print service", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    const { device } = fakePrinter()
    const bluetooth = fakeBluetooth({ pick: () => Promise.resolve(device) })
    await chooseWebBluetoothPrinter(bluetooth)
    expect(bluetooth.requestDevice).toHaveBeenCalledWith({
      filters: [{ services: [PRINT_SERVICE] }],
    })
  })

  test("names the chosen printer and records the way in its address", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    const { device } = fakePrinter()
    expect(
      await chooseWebBluetoothPrinter(
        fakeBluetooth({ pick: () => Promise.resolve(device) })
      )
    ).toEqual({
      ok: true,
      value: { address: "web-bluetooth:printer-1", name: "MPT-II" },
    })
  })

  test("names a nameless printer by its address", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    const { device } = fakePrinter({ name: " " })
    expect(
      await chooseWebBluetoothPrinter(
        fakeBluetooth({ pick: () => Promise.resolve(device) })
      )
    ).toEqual({
      ok: true,
      value: {
        address: "web-bluetooth:printer-1",
        name: "web-bluetooth:printer-1",
      },
    })
  })

  test("keeps the chosen printer and forgets every other one", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    const earlier = fakePrinter({ id: "printer-0" }).device
    const chosen = fakePrinter().device
    const chosenAsRemembered = fakePrinter().device
    await chooseWebBluetoothPrinter(
      fakeBluetooth({
        pick: () => Promise.resolve(chosen),
        remembered: [earlier, chosenAsRemembered],
      })
    )
    expect(earlier.forget).toHaveBeenCalledOnce()
    expect(chosen.forget).not.toHaveBeenCalled()
    expect(chosenAsRemembered.forget).not.toHaveBeenCalled()
  })

  test("changes nothing when staff closes the picker", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    const earlier = fakePrinter().device
    expect(
      await chooseWebBluetoothPrinter(fakeBluetooth({ remembered: [earlier] }))
    ).toEqual({ ok: true, value: null })
    expect(earlier.forget).not.toHaveBeenCalled()
  })

  test("says Bluetooth is off when the picker refuses and the browser reports Bluetooth LE unavailable", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    expect(
      await chooseWebBluetoothPrinter(
        fakeBluetooth({
          pick: () =>
            Promise.reject(
              new DOMException(
                "Web Bluetooth API globally disabled.",
                "NotFoundError"
              )
            ),
          available: false,
        })
      )
    ).toEqual({ ok: false, error: "noAnswerOrBluetoothOff" })
  })

  test("reads any other picker failure as unsupported", async () => {
    const { chooseWebBluetoothPrinter } = await freshModule()
    expect(
      await chooseWebBluetoothPrinter(
        fakeBluetooth({
          pick: () =>
            Promise.reject(new DOMException("Blocked", "SecurityError")),
        })
      )
    ).toEqual({ ok: false, error: "unsupported" })
  })
})

describe("printOverWebBluetooth", () => {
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

  const address = "web-bluetooth:printer-1"

  test("writes exactly the bytes given in chunks of at most 180 and disconnects", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server, service, written } = fakePrinter()
    const bytes = Uint8Array.from({ length: 400 }, (_, index) => index % 256)
    expect(
      await settled(
        printOverWebBluetooth(
          fakeBluetooth({ remembered: [device] }),
          address,
          bytes
        )
      )
    ).toEqual({ ok: true, value: "printed" })
    expect(server.getPrimaryService).toHaveBeenCalledWith(PRINT_SERVICE)
    expect(service.getCharacteristic).toHaveBeenCalledWith(PRINT_CHARACTERISTIC)
    expect(written.map((chunk) => chunk.length)).toEqual([180, 180, 40])
    expect(Uint8Array.from(written.flatMap((chunk) => [...chunk]))).toEqual(
      bytes
    )
    expect(server.disconnect).toHaveBeenCalled()
  })

  test("opens the picker before anything else when the browser does not remember printers", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, written } = fakePrinter()
    const bluetooth = fakeBluetooth({ pick: () => Promise.resolve(device) })
    const printing = printOverWebBluetooth(
      bluetooth,
      address,
      Uint8Array.of(0x0a)
    )
    expect(bluetooth.requestDevice).toHaveBeenCalledOnce()
    expect(await settled(printing)).toEqual({ ok: true, value: "printed" })
    expect(written).toEqual([Uint8Array.of(0x0a)])
  })

  test("prints again in the session without the picker", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, written } = fakePrinter()
    const bluetooth = fakeBluetooth({ pick: () => Promise.resolve(device) })
    await settled(
      printOverWebBluetooth(bluetooth, address, Uint8Array.of(0x0a))
    )
    await settled(
      printOverWebBluetooth(bluetooth, address, Uint8Array.of(0x0b))
    )
    expect(bluetooth.requestDevice).toHaveBeenCalledOnce()
    expect(written).toEqual([Uint8Array.of(0x0a), Uint8Array.of(0x0b)])
  })

  test("prints nothing and fails nothing when staff closes the picker at a print", async () => {
    const { printOverWebBluetooth } = await freshModule()
    expect(
      await settled(
        printOverWebBluetooth(fakeBluetooth({}), address, Uint8Array.of(0x0a))
      )
    ).toEqual({ ok: true, value: "pickerClosed" })
  })

  test("prints on the remembered printer without the picker", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, written } = fakePrinter()
    const bluetooth = fakeBluetooth({ remembered: [device] })
    await settled(
      printOverWebBluetooth(bluetooth, address, Uint8Array.of(0x0a))
    )
    expect(bluetooth.requestDevice).not.toHaveBeenCalled()
    expect(written).toEqual([Uint8Array.of(0x0a)])
  })

  test("waits for a remembered printer to advertise before connecting", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server } = fakePrinter()
    expect(
      await settled(
        printOverWebBluetooth(
          fakeBluetooth({ remembered: [device] }),
          address,
          Uint8Array.of(0x0a)
        )
      )
    ).toEqual({ ok: true, value: "printed" })
    expect(device.watchAdvertisements.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(server.connect).mock.invocationCallOrder[0] ?? 0
    )
  })

  test("says the printer did not answer when a remembered printer never advertises", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server } = fakePrinter({ advertises: false })
    const printing = printOverWebBluetooth(
      fakeBluetooth({ remembered: [device] }),
      address,
      Uint8Array.of(0x0a)
    )
    await vi.advanceTimersByTimeAsync(15_000)
    expect(await printing).toEqual({
      ok: false,
      error: "noAnswerOrBluetoothOff",
    })
    expect(server.connect).not.toHaveBeenCalled()
  })

  test("looks for a remembered printer again after a print that failed", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, written, air } = fakePrinter({ advertises: false })
    const bluetooth = fakeBluetooth({ remembered: [device] })
    const failing = printOverWebBluetooth(
      bluetooth,
      address,
      Uint8Array.of(0x0a)
    )
    await vi.advanceTimersByTimeAsync(15_000)
    expect(await failing).toEqual({
      ok: false,
      error: "noAnswerOrBluetoothOff",
    })
    air.advertises = true
    expect(
      await settled(
        printOverWebBluetooth(bluetooth, address, Uint8Array.of(0x0b))
      )
    ).toEqual({ ok: true, value: "printed" })
    expect(device.watchAdvertisements).toHaveBeenCalledTimes(2)
    expect(written).toEqual([Uint8Array.of(0x0b)])
  })

  test("connects a printer picked in this session without waiting for an advertisement", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device } = fakePrinter()
    await settled(
      printOverWebBluetooth(
        fakeBluetooth({ pick: () => Promise.resolve(device) }),
        address,
        Uint8Array.of(0x0a)
      )
    )
    expect(device.watchAdvertisements).not.toHaveBeenCalled()
  })

  test("says access was withdrawn when the browser no longer remembers the printer", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const bluetooth = fakeBluetooth({ remembered: [] })
    expect(
      await settled(
        printOverWebBluetooth(bluetooth, address, Uint8Array.of(0x0a))
      )
    ).toEqual({ ok: false, error: "accessWithdrawn" })
    expect(bluetooth.requestDevice).not.toHaveBeenCalled()
  })

  test("says the printer or Bluetooth did not answer when it does not connect", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server } = fakePrinter({
      connect: () =>
        Promise.reject(new DOMException("Connection failed", "NetworkError")),
    })
    expect(
      await settled(
        printOverWebBluetooth(
          fakeBluetooth({ remembered: [device] }),
          address,
          Uint8Array.of(0x0a)
        )
      )
    ).toEqual({ ok: false, error: "noAnswerOrBluetoothOff" })
    expect(server.disconnect).toHaveBeenCalled()
  })

  test("gives up after 15 seconds and disconnects", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server } = fakePrinter({
      connect: () => new Promise<void>(() => {}),
    })
    const printing = printOverWebBluetooth(
      fakeBluetooth({ remembered: [device] }),
      address,
      Uint8Array.of(0x0a)
    )
    await vi.advanceTimersByTimeAsync(14_999)
    expect(server.disconnect).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(await printing).toEqual({
      ok: false,
      error: "noAnswerOrBluetoothOff",
    })
    expect(server.disconnect).toHaveBeenCalled()
  })

  test("says the write failed and still disconnects", async () => {
    const { printOverWebBluetooth } = await freshModule()
    const { device, server } = fakePrinter({
      write: () =>
        Promise.reject(new DOMException("GATT error", "NetworkError")),
    })
    expect(
      await settled(
        printOverWebBluetooth(
          fakeBluetooth({ remembered: [device] }),
          address,
          Uint8Array.of(0x0a)
        )
      )
    ).toEqual({ ok: false, error: "writeFailed" })
    expect(server.disconnect).toHaveBeenCalled()
  })
})

describe("forgetWebBluetoothPrinters", () => {
  test("forgets the printer of this session and every remembered one", async () => {
    const {
      chooseWebBluetoothPrinter,
      forgetWebBluetoothPrinters,
      printOverWebBluetooth,
    } = await freshModule()
    const chosen = fakePrinter().device
    const remembered = fakePrinter({ id: "printer-2" }).device
    const bluetooth = fakeBluetooth({ pick: () => Promise.resolve(chosen) })
    await chooseWebBluetoothPrinter(bluetooth)
    await forgetWebBluetoothPrinters({
      ...bluetooth,
      getDevices: () => Promise.resolve([remembered]),
    })
    expect(chosen.forget).toHaveBeenCalledOnce()
    expect(remembered.forget).toHaveBeenCalledOnce()
    await printOverWebBluetooth(
      bluetooth,
      "web-bluetooth:printer-1",
      Uint8Array.of(0x0a)
    )
    expect(bluetooth.requestDevice).toHaveBeenCalledTimes(2)
  })
})
