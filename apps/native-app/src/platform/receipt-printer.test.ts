import { readFileSync } from "node:fs"
import { describe, expect, test, vi } from "vitest"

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
    ).toEqual({ ok: true, value: undefined })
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
