import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const setStringAsync = vi.hoisted(() =>
  vi.fn<(text: string) => Promise<boolean>>()
)
vi.mock("expo-clipboard", () => ({ setStringAsync }))

const { canReadPassword, getPasswordManager, readPassword, savePassword } =
  await import("./password-manager.web.ts")

class PasswordCredential {
  readonly init: Readonly<Record<string, string>>
  constructor(init: Readonly<Record<string, string>>) {
    this.init = init
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("a Chromium browser", () => {
  const store = vi.fn<(credential: unknown) => Promise<void>>()
  const get = vi.fn<(options: unknown) => Promise<unknown>>()

  beforeEach(() => {
    store.mockReset().mockResolvedValue()
    get.mockReset()
    vi.stubGlobal("PasswordCredential", PasswordCredential)
    vi.stubGlobal("navigator", { credentials: { store, get } })
  })

  it("never claims a password was saved, only that it was handed over", async () => {
    expect(getPasswordManager()).toBe("unconfirmed")
    expect(await savePassword("Café", "some words")).toBe("handedOver")
    expect(store.mock.calls).toEqual([
      [
        new PasswordCredential({
          id: "Café",
          name: "Café",
          password: "some words",
        }),
      ],
    ])
    store.mockRejectedValue(new Error("refused"))
    expect(await savePassword("Café", "some words")).toBe("failed")
  })

  it("reads the picked password and rejects when there is none", async () => {
    expect(canReadPassword()).toBe(true)
    get.mockResolvedValue({ password: "some words" })
    expect(await readPassword()).toBe("some words")
    get.mockResolvedValue(null)
    await expect(readPassword()).rejects.toThrow()
  })
})

it("copies the password where the browser cannot save one", async () => {
  setStringAsync.mockResolvedValue(true)
  expect(getPasswordManager()).toBe("clipboard")
  expect(canReadPassword()).toBe(false)
  expect(await savePassword("Café", "some words")).toBe("handedOver")
  expect(setStringAsync).toHaveBeenCalledWith("some words")
  setStringAsync.mockResolvedValue(false)
  expect(await savePassword("Café", "some words")).toBe("failed")
})
