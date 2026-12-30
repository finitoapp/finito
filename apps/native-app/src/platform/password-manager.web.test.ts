import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  getPasswordManager,
  readPassword,
  savePassword,
} from "./password-manager.web.ts"

const password = Promise.resolve("some words")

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
    expect(getPasswordManager()).toBe("save")
    expect(await savePassword("Café", password)).toBe("handedOver")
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
    expect(await savePassword("Café", password)).toBe("failed")
  })

  it("reads the picked password and rejects when there is none", async () => {
    get.mockResolvedValue({ password: "some words" })
    expect(await readPassword()).toBe("some words")
    get.mockResolvedValue(null)
    await expect(readPassword()).rejects.toThrow()
  })
})

it("copies the password where the browser cannot save one", async () => {
  const write = vi.fn<(items: unknown) => Promise<void>>()
  vi.stubGlobal("navigator", { clipboard: { write } })
  vi.stubGlobal(
    "ClipboardItem",
    class {
      readonly data: Readonly<Record<string, Promise<Blob>>>
      constructor(data: Readonly<Record<string, Promise<Blob>>>) {
        this.data = data
      }
    }
  )
  expect(getPasswordManager()).toBe("clipboard")

  let derived = (_: string) => {}
  const pending = savePassword(
    "Café",
    new Promise<string>((resolve) => {
      derived = resolve
    })
  )
  // Within the tap, before the password is there: Safari refuses a later one.
  expect(write).toHaveBeenCalledTimes(1)
  derived("some words")
  expect(await pending).toBe("handedOver")
  const [[item]] = write.mock.calls[0] as [
    [{ data: Record<string, Promise<Blob>> }],
  ]
  expect(await (await item.data["text/plain"])?.text()).toBe("some words")

  write.mockRejectedValue(new Error("refused"))
  expect(await savePassword("Café", password)).toBe("failed")
})
