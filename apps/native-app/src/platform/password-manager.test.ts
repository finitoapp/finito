import { beforeEach, expect, it, vi } from "vitest"

const nativeModule = vi.hoisted(() => ({
  isAvailable: vi.fn<() => boolean>(),
  save: vi.fn<(username: string, password: string) => Promise<string>>(),
  read: vi.fn<() => Promise<string | null>>(),
}))
vi.mock("expo", () => ({
  NativeModule: class {},
  requireOptionalNativeModule: () => nativeModule,
}))

const { getPasswordManager, savePassword } = await import(
  "./password-manager.ts"
)

beforeEach(() => {
  nativeModule.isAvailable.mockReturnValue(true)
})

it("offers no password manager where the device has none", () => {
  expect(getPasswordManager()).toBe("save")
  nativeModule.isAvailable.mockReturnValue(false)
  expect(getPasswordManager()).toBe("none")
})

it("passes on what the password manager answered and hides what it threw", async () => {
  const password = Promise.resolve("some words")
  nativeModule.save.mockResolvedValue("cancelled")
  expect(await savePassword("Café", password)).toBe("cancelled")
  nativeModule.save.mockRejectedValue(new Error("some words"))
  expect(await savePassword("Café", password)).toBe("failed")
  expect(await savePassword("Café", Promise.reject(new Error()))).toBe("failed")
})

it("offers no password manager in an APK built before the module", async () => {
  vi.resetModules()
  vi.doMock("expo", () => ({
    NativeModule: class {},
    requireOptionalNativeModule: () => null,
  }))
  const withoutModule = await import("./password-manager.ts")
  expect(withoutModule.getPasswordManager()).toBe("none")
  expect(
    await withoutModule.savePassword("Café", Promise.resolve("some words"))
  ).toBe("unavailable")
  expect(await withoutModule.readPassword()).toBeNull()
})
