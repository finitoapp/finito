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

const { canReadPassword, getPasswordManager, savePassword } = await import(
  "./password-manager.ts"
)

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
const kotlin = read(
  "../../modules/finito-password-manager/android/src/main/java/fit/finito/passwordmanager/FinitoPasswordManagerModule.kt"
)

beforeEach(() => {
  nativeModule.isAvailable.mockReturnValue(true)
})

it("offers no password manager where the device has none", () => {
  expect(getPasswordManager()).toBe("confirmed")
  nativeModule.isAvailable.mockReturnValue(false)
  expect(getPasswordManager()).toBe("none")
  expect(canReadPassword()).toBe(false)
})

it("passes on what the password manager answered and hides what it threw", async () => {
  nativeModule.save.mockResolvedValue("cancelled")
  expect(await savePassword("Café", "some words")).toBe("cancelled")
  nativeModule.save.mockRejectedValue(new Error("some words"))
  expect(await savePassword("Café", "some words")).toBe("failed")
})

it("names the module and its functions the same in JS and Kotlin", () => {
  expect(read("./password-manager.ts")).toContain('"FinitoPasswordManager"')
  expect(kotlin).toContain('Name("FinitoPasswordManager")')
  expect(kotlin).toContain('Function("isAvailable")')
  expect(kotlin).toContain('AsyncFunction("save")')
  expect(kotlin).toContain('AsyncFunction("read")')
})

it("logs nothing about the password and forwards no provider message", () => {
  expect(kotlin).not.toMatch(/\bLog\.|println|\.message|errorMessage/u)
})
