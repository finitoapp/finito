import { readFileSync } from "node:fs"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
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
const builtIn = vi.hoisted(() => ({
  module: {
    isAvailable: vi.fn(() => true),
    print: vi.fn((_rowsJson: string) => Promise.resolve<unknown>(null)),
  },
  swap: (_module: unknown) => {},
}))
const encoder = vi.hoisted(() => ({ calls: 0 }))
vi.mock("react-native", () => ({ Linking: { openSettings: vi.fn() } }))
vi.mock("expo", () => ({
  requireOptionalNativeModule: (name: string) =>
    name === "FinitoNexgoPrinter" ? builtIn.module : nativeModule,
}))
vi.mock("../e2e/e2e-receipt-printer.ts", () => ({
  onE2eReceiptPrinterChange: () => {},
  onE2eBuiltInPrinterChange: (swap: (module: unknown) => void) => {
    builtIn.swap = swap
  },
}))
vi.mock(
  "@payky/core/integrations/escpos/escpos-encoder",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@payky/core/integrations/escpos/escpos-encoder")
      >()
    return {
      ...actual,
      encodePrint: (sections: Parameters<typeof actual.encodePrint>[0]) => {
        encoder.calls += 1
        return actual.encodePrint(sections)
      },
    }
  }
)

const {
  listPairedDevices,
  onPairedDevicesChange,
  printOnReceiptPrinter,
  receiptPrinterFailureOf,
  withBuiltInPrinter,
} = await import("./receipt-printer.ts")
const { encodePrint } = await import(
  "@payky/core/integrations/escpos/escpos-encoder"
)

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

const builtInPrinterCodes = {
  UNSUPPORTED: "unsupported",
  OUT_OF_PAPER: "outOfPaper",
  OVERHEATED: "overheated",
  BUSY: "busy",
  NO_ANSWER: "noAnswer",
  WRITE_FAILED: "writeFailed",
} as const

describe("receiptPrinterFailureOf", () => {
  test.each(Object.entries(nativeCodes))("reads %s as %s", (code, failure) => {
    expect(receiptPrinterFailureOf(rejection(code))).toBe(failure)
  })

  test.each(Object.entries(builtInPrinterCodes))(
    "reads the built-in printer's %s as %s",
    (code, failure) => {
      expect(receiptPrinterFailureOf(rejection(code))).toBe(failure)
    }
  )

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

const textSection = (text: string) =>
  [
    { charset: "windows-1250", rows: [{ type: "text", text, align: "left" }] },
  ] as const

const terminalPrinter = NonEmptyString255("Terminal printer")

describe("withBuiltInPrinter", () => {
  afterEach(() => builtIn.swap(null))

  test("reads no printer chosen as the built-in printer on a device that has one", () => {
    expect(withBuiltInPrinter(null, terminalPrinter)).toEqual({
      address: "nexgo:built-in",
      name: "Terminal printer",
      charset: "windows-1250",
    })
  })

  test("leaves no printer chosen on a device without a printer of its own", () => {
    builtIn.swap({ isAvailable: () => false, print: builtIn.module.print })
    expect(withBuiltInPrinter(null, terminalPrinter)).toBeNull()
  })

  test("keeps a chosen Bluetooth printer over the built-in one", () => {
    const chosen = {
      address: NonEmptyString255("00:11:22:33:44:55"),
      name: NonEmptyString255("MPT-II"),
      charset: "cp852",
    } as const
    expect(withBuiltInPrinter(chosen, terminalPrinter)).toBe(chosen)
  })

  test("asks the module whether it has a printer only once", () => {
    const isAvailable = vi.fn(() => true)
    builtIn.swap({ isAvailable, print: builtIn.module.print })
    withBuiltInPrinter(null, terminalPrinter)
    withBuiltInPrinter(null, terminalPrinter)
    expect(isAvailable).toHaveBeenCalledOnce()
  })
})

describe("printOnReceiptPrinter", () => {
  test("hands the module the encoded print as base64", async () => {
    const sections = textSection("Čaj")
    expect(await printOnReceiptPrinter("00:11:22:33:44:55", sections)).toEqual({
      ok: true,
      value: "printed",
    })
    expect(nativeModule.print).toHaveBeenLastCalledWith(
      "00:11:22:33:44:55",
      btoa(String.fromCharCode(...encodePrint(sections)))
    )
  })

  test("says the printer did not answer", async () => {
    nativeModule.print.mockRejectedValueOnce(rejection("NO_ANSWER"))
    expect(
      await printOnReceiptPrinter("00:11:22:33:44:55", textSection("x"))
    ).toEqual({ ok: false, error: "noAnswer" })
  })

  test("sends the built-in printer every section's rows, an image as base64 dots, and no ESC/POS over Bluetooth", async () => {
    encoder.calls = 0
    nativeModule.print.mockClear()
    nativeModule.requestPermission.mockClear()
    const longLine = "Espresso doppio s mlékem a skořicí navíc"
    expect(
      await printOnReceiptPrinter("nexgo:built-in", [
        {
          charset: "cp852",
          rows: [
            {
              type: "image",
              raster: { width: 8, height: 2, dots: Uint8Array.of(0xff, 0x81) },
            },
            { type: "text", text: "Kavárna", align: "center", emphasis: true },
            { type: "separator" },
          ],
        },
        {
          charset: "plain",
          rows: [
            { type: "text", text: "Celkem", align: "right", size: "large" },
            { type: "text", text: longLine, align: "left" },
          ],
        },
      ])
    ).toEqual({ ok: true, value: "printed" })
    const [rowsJson] = builtIn.module.print.mock.lastCall ?? []
    expect(JSON.parse(rowsJson ?? "")).toEqual({
      rows: [
        { type: "image", width: 8, height: 2, dots: "/4E=" },
        { type: "text", text: "Kavárna", align: "center", emphasis: true },
        { type: "separator" },
        { type: "text", text: "Celkem", align: "right", size: "large" },
        { type: "text", text: "Espresso doppio s mlékem a", align: "left" },
        { type: "text", text: "skořicí navíc", align: "left" },
      ],
    })
    expect(encoder.calls).toBe(0)
    expect(nativeModule.print).not.toHaveBeenCalled()
    expect(nativeModule.requestPermission).not.toHaveBeenCalled()
  })

  test("says the built-in printer is out of paper", async () => {
    builtIn.module.print.mockRejectedValueOnce(rejection("OUT_OF_PAPER"))
    expect(
      await printOnReceiptPrinter("nexgo:built-in", textSection("x"))
    ).toEqual({ ok: false, error: "outOfPaper" })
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
      await printOnReceiptPrinter("web-bluetooth:printer-1", textSection("x"))
    ).toEqual({ ok: true, value: "printed" })
    expect(characteristic.writeValueWithResponse).toHaveBeenCalledOnce()
    expect(port.open).not.toHaveBeenCalled()
    vi.useFakeTimers()
    const printing = printOnReceiptPrinter("web-serial", textSection("x"))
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
