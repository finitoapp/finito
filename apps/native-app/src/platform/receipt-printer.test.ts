import { readFileSync } from "node:fs"
import { afterEach, describe, expect, test, vi } from "vitest"

const nativeModule = vi.hoisted(() => ({
  requestPermission: vi.fn(() => Promise.resolve<unknown>({ granted: true })),
  listPairedDevices: vi.fn((): unknown => []),
  print: vi.fn((_address: string, _base64: string) =>
    Promise.resolve<unknown>(null)
  ),
  openBluetoothSettings: vi.fn(),
  addListener: vi.fn((_eventName: string, _listener: () => void) => ({
    remove: vi.fn(),
  })),
}))
vi.mock("react-native", () => ({ Linking: { openSettings: vi.fn() } }))
vi.mock("expo", () => ({ requireOptionalNativeModule: () => nativeModule }))
vi.mock("../e2e/e2e-receipt-printer.ts", () => ({
  onE2eReceiptPrinterChange: () => {},
}))

const {
  listPairedDevices,
  onPairedDevicesChange,
  printOnReceiptPrinter,
  receiptPrinterFailureOf,
} = await import("./receipt-printer.ts")

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const js = read("./receipt-printer.ts")
const moduleRoot = "../../modules/finito-receipt-printer/android/src/main/"
const kotlin = read(
  `${moduleRoot}java/fit/finito/receiptprinter/FinitoReceiptPrinterModule.kt`
)
const manifest = read(`${moduleRoot}AndroidManifest.xml`)

const rejection = (code: string) => Object.assign(new Error(code), { code })

const nativeCodes = {
  BLUETOOTH_OFF: "bluetoothOff",
  PERMISSION_DENIED: "permissionDenied",
  NOT_PAIRED: "notPaired",
  NO_ANSWER: "noAnswer",
  WRITE_FAILED: "writeFailed",
} as const

describe("the receipt printer's Android module", () => {
  test("names the module and its functions the same in JS and Kotlin", () => {
    expect(js).toContain('"FinitoReceiptPrinter"')
    expect(kotlin).toContain('Name("FinitoReceiptPrinter")')
    expect(kotlin).toContain('AsyncFunction("requestPermission")')
    expect(kotlin).toContain('Function("listPairedDevices")')
    expect(kotlin).toContain('AsyncFunction("print")')
    expect(kotlin).toContain('Function("openBluetoothSettings")')
    expect(js).toContain('"onPairedDevicesChange"')
    expect(kotlin).toContain('= "onPairedDevicesChange"')
  })

  test("tells the page when Android pairs or unpairs a device", () => {
    expect(kotlin).toContain("BluetoothDevice.ACTION_BOND_STATE_CHANGED")
    const listener = () => {}
    const stopListening = onPairedDevicesChange(listener)
    expect(nativeModule.addListener).toHaveBeenCalledWith(
      "onPairedDevicesChange",
      listener
    )
    stopListening()
    const subscription = nativeModule.addListener.mock.results[0]?.value
    expect(subscription?.remove).toHaveBeenCalledOnce()
  })

  test("grants a held permission without opening Android's permission screen", () => {
    expect(kotlin).toMatch(
      /if \(hasConnectPermission\(\)\) \{\s*promise\.resolve\(mapOf\("granted" to true\)\)/
    )
  })

  test("rejects with the codes the wrapper reads", () => {
    for (const code of Object.keys(nativeCodes))
      expect(kotlin).toContain(`printerError("${code}"`)
  })

  test("asks for Bluetooth connect only, never to scan", () => {
    expect(manifest).toContain("android.permission.BLUETOOTH_CONNECT")
    expect(manifest).not.toContain("BLUETOOTH_SCAN")
    expect(manifest).not.toContain("LOCATION")
  })
})

describe("receiptPrinterFailureOf", () => {
  test.each(Object.entries(nativeCodes))("reads %s as %s", (code, failure) => {
    expect(receiptPrinterFailureOf(rejection(code))).toBe(failure)
  })

  test("reads anything else as a failed write", () => {
    expect(receiptPrinterFailureOf(rejection("SOMETHING_NEW"))).toBe(
      "writeFailed"
    )
    expect(receiptPrinterFailureOf(new Error("plain"))).toBe("writeFailed")
  })
})

describe("listPairedDevices", () => {
  test("lists paired devices, naming a nameless one by its address", async () => {
    nativeModule.listPairedDevices.mockReturnValueOnce([
      { name: "MPT-II", address: "00:11:22:33:44:55", isPrinter: true },
      { name: "", address: "00:11:22:33:44:66", isPrinter: false },
    ])
    expect(await listPairedDevices()).toEqual({
      ok: true,
      value: [
        { name: "MPT-II", address: "00:11:22:33:44:55", isPrinter: true },
        {
          name: "00:11:22:33:44:66",
          address: "00:11:22:33:44:66",
          isPrinter: false,
        },
      ],
    })
  })

  test("says the permission is denied without asking the module", async () => {
    nativeModule.requestPermission.mockResolvedValueOnce({ granted: false })
    nativeModule.listPairedDevices.mockClear()
    expect(await listPairedDevices()).toEqual({
      ok: false,
      error: "permissionDenied",
    })
    expect(nativeModule.listPairedDevices).not.toHaveBeenCalled()
  })

  test("says Bluetooth is off", async () => {
    nativeModule.listPairedDevices.mockImplementationOnce(() => {
      throw rejection("BLUETOOTH_OFF")
    })
    expect(await listPairedDevices()).toEqual({
      ok: false,
      error: "bluetoothOff",
    })
  })
})

describe("printOnReceiptPrinter", () => {
  test("hands the module the bytes as base64", async () => {
    expect(
      await printOnReceiptPrinter(
        "00:11:22:33:44:55",
        Uint8Array.of(0x1b, 0x40, 0xe8)
      )
    ).toEqual({ ok: true, value: "printed" })
    expect(nativeModule.print).toHaveBeenLastCalledWith(
      "00:11:22:33:44:55",
      "G0Do"
    )
  })

  test("says the printer did not answer", async () => {
    nativeModule.print.mockRejectedValueOnce(rejection("NO_ANSWER"))
    expect(
      await printOnReceiptPrinter("00:11:22:33:44:55", Uint8Array.of(0x0a))
    ).toEqual({ ok: false, error: "noAnswer" })
  })
})

describe("in a browser", () => {
  const PRINT_ON_ANY_PORT = { baudRate: 9600 }

  const serialWith = (
    ports: ReadonlyArray<{ forget: () => Promise<void> }>
  ) => {
    const port = {
      writable: new WritableStream<Uint8Array>(),
      open: vi.fn(() => Promise.resolve()),
      close: vi.fn(() => Promise.resolve()),
      forget: vi.fn(() => Promise.resolve()),
    }
    return {
      port,
      serial: {
        requestPort: vi.fn(() => Promise.resolve(port)),
        getPorts: vi.fn(() => Promise.resolve([...ports, port])),
      },
    }
  }

  const bluetoothWith = (id: string, available = true) => {
    const characteristic = {
      writeValueWithResponse: vi.fn(() => Promise.resolve()),
    }
    const server = {
      connect: vi.fn(() => Promise.resolve(server)),
      disconnect: vi.fn(),
      getPrimaryService: vi.fn(() =>
        Promise.resolve({
          getCharacteristic: () => Promise.resolve(characteristic),
        })
      ),
    }
    const device = {
      id,
      name: "MPT-II",
      gatt: server,
      forget: vi.fn(() => Promise.resolve()),
      addEventListener: vi.fn(),
    }
    return {
      device,
      characteristic,
      bluetooth: {
        requestDevice: vi.fn(() => Promise.resolve(device)),
        getAvailability: vi.fn(() => Promise.resolve(available)),
        getDevices: vi.fn(() => Promise.resolve([device])),
      },
    }
  }

  const inBrowser = async (browser: {
    readonly serial?: unknown
    readonly bluetooth?: unknown
    readonly platform?: string
  }) => {
    vi.resetModules()
    vi.doMock("expo", () => ({ requireOptionalNativeModule: () => null }))
    vi.stubGlobal("navigator", {
      ...(browser.serial === undefined ? {} : { serial: browser.serial }),
      ...(browser.bluetooth === undefined
        ? {}
        : { bluetooth: browser.bluetooth }),
      userAgentData: { platform: browser.platform ?? "macOS" },
    })
    return import("./receipt-printer.ts")
  }

  afterEach(() => {
    vi.doUnmock("expo")
    vi.unstubAllGlobals()
  })

  test.each(["macOS", "Android"])(
    "offers Bluetooth LE first on %s and the serial port as the other way",
    async (platform) => {
      const { browserPrinterWays } = await inBrowser({
        serial: serialWith([]).serial,
        bluetooth: bluetoothWith("printer-1").bluetooth,
        platform,
      })
      expect(await browserPrinterWays()).toEqual(["bluetoothLe", "serialPort"])
    }
  )

  test("offers only the way the browser has", async () => {
    const onlyBluetooth = await inBrowser({
      bluetooth: bluetoothWith("printer-1").bluetooth,
    })
    expect(await onlyBluetooth.browserPrinterWays()).toEqual(["bluetoothLe"])
    expect(onlyBluetooth.receiptPrinterChoice()).toBe("browserPicker")
    const neither = await inBrowser({})
    expect(await neither.browserPrinterWays()).toEqual([])
    expect(neither.receiptPrinterChoice()).toBeNull()
  })

  test("leaves Bluetooth LE out where the browser reports it unavailable", async () => {
    const { browserPrinterWays } = await inBrowser({
      serial: serialWith([]).serial,
      bluetooth: bluetoothWith("printer-1", false).bluetooth,
    })
    expect(await browserPrinterWays()).toEqual(["serialPort"])
  })

  test("prints the way the printer was chosen", async () => {
    const { serial, port } = serialWith([])
    const { bluetooth, characteristic } = bluetoothWith("printer-1")
    const { printOnReceiptPrinter } = await inBrowser({ serial, bluetooth })
    expect(
      await printOnReceiptPrinter("web-bluetooth:printer-1", Uint8Array.of(1))
    ).toEqual({ ok: true, value: "printed" })
    expect(characteristic.writeValueWithResponse).toHaveBeenCalledOnce()
    expect(port.open).not.toHaveBeenCalled()
    vi.useFakeTimers()
    const printing = printOnReceiptPrinter("web-serial", Uint8Array.of(1))
    await vi.runAllTimersAsync()
    expect(await printing).toEqual({ ok: true, value: "printed" })
    vi.useRealTimers()
    expect(port.open).toHaveBeenCalledWith(PRINT_ON_ANY_PORT)
    expect(characteristic.writeValueWithResponse).toHaveBeenCalledOnce()
  })

  test("choosing over Bluetooth LE forgets the granted serial ports", async () => {
    const earlierPort = { forget: vi.fn(() => Promise.resolve()) }
    const { serial } = serialWith([earlierPort])
    const { bluetooth } = bluetoothWith("printer-1")
    const { choosePrinterInBrowser } = await inBrowser({ serial, bluetooth })
    expect(await choosePrinterInBrowser("bluetoothLe")).toEqual({
      ok: true,
      value: { address: "web-bluetooth:printer-1", name: "MPT-II" },
    })
    expect(earlierPort.forget).toHaveBeenCalledOnce()
  })

  test("choosing over the serial port forgets the Bluetooth LE printers", async () => {
    const { serial } = serialWith([])
    const { bluetooth, device } = bluetoothWith("printer-1")
    const { choosePrinterInBrowser } = await inBrowser({ serial, bluetooth })
    expect(await choosePrinterInBrowser("serialPort")).toEqual({
      ok: true,
      value: { address: "web-serial", name: "web-serial" },
    })
    expect(device.forget).toHaveBeenCalledOnce()
  })
})
