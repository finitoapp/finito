import { readFileSync } from "node:fs"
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

it("logs nothing about the password and forwards no provider message", () => {
  const kotlin = readFileSync(
    new URL(
      "../../modules/finito-password-manager/android/src/main/java/fit/finito/passwordmanager/FinitoPasswordManagerModule.kt",
      import.meta.url
    ),
    "utf8"
  )
  expect(kotlin).not.toMatch(/\bLog\.|println|\.message|errorMessage/u)
})
