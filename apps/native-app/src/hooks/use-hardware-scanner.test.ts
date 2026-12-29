import { expect, test, vi } from "vitest"
import type { HardwareKeyEvent } from "../platform/hardware-keys.ts"

const keys = vi.hoisted(() => ({
  listener: undefined as ((event: HardwareKeyEvent) => void) | undefined,
}))

// No React renderer runs in this suite: the hook's effect runs at the call.
vi.mock("react", () => ({
  useCallback: <T>(callback: T) => callback,
  useEffectEvent: <T>(callback: T) => callback,
}))
vi.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void) => effect(),
}))
vi.mock("jotai", () => ({ useAtomValue: () => false }))
vi.mock("../atoms/route-locked.ts", () => ({ routeLockedAtom: {} }))
vi.mock("../platform/hardware-keys", () => ({
  addHardwareKeyListener: (listener: (event: HardwareKeyEvent) => void) => {
    keys.listener = listener
    return () => {}
  },
}))

const { useHardwareScanner } = await import("./use-hardware-scanner.ts")

/** Types `code` and Enter, `gap` ms apart; the keys kept from their default. */
const typeCode = (code: string, gap: number): ReadonlyArray<string> => {
  const prevented: string[] = []
  for (const [index, key] of [...code, "Enter"].entries()) {
    keys.listener?.({
      key,
      timeStamp: index * gap,
      inTextField: false,
      preventDefault: () => prevented.push(key),
    })
  }
  return prevented
}

test("keeps a scan's closing Enter from the button in focus", () => {
  const onScan = vi.fn()
  useHardwareScanner({ enabled: true, onScan })

  expect(typeCode("12345678", 5)).toEqual(["Enter"])
  expect(onScan).toHaveBeenCalledExactlyOnceWith("12345678")
})

test("leaves an Enter that closes no scan to the button in focus", () => {
  const onScan = vi.fn()
  useHardwareScanner({ enabled: true, onScan })

  expect(typeCode("12345678", 200)).toEqual([])
  expect(onScan).not.toHaveBeenCalled()
})
