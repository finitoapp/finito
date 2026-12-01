import { afterEach, describe, expect, test, vi } from "vitest"
import {
  createMemoryStore,
  createSiteStore,
  createUpstashStore,
} from "./site-store"
import { testSlug } from "./site-test-fixtures"

describe("withSiteLock", () => {
  test("runs one write of a site at a time, and frees the site after it", async () => {
    const { store, entries } = createMemoryStore()
    const sites = createSiteStore(store)
    const order: string[] = []
    const write = (name: string) =>
      sites.withSiteLock(testSlug("bistro"), async () => {
        order.push(`${name} start`)
        await new Promise((resolve) => setTimeout(resolve, 10))
        order.push(`${name} end`)
      })

    await Promise.all([write("a"), write("b")])

    expect(order).toEqual(["a start", "a end", "b start", "b end"])
    expect(entries.has("bs:lock:bistro")).toBe(false)
  })

  test("waits while another function holds the site's lock, and locks sites apart", async () => {
    const { store, entries } = createMemoryStore()
    const sites = createSiteStore(store)
    entries.set("bs:lock:bistro", "1")
    setTimeout(() => entries.delete("bs:lock:bistro"), 120)

    expect(
      await sites.withSiteLock(testSlug("kavarna"), async () => "kavarna")
    ).toBe("kavarna")
    expect(entries.has("bs:lock:bistro")).toBe(true)
    expect(
      await sites.withSiteLock(testSlug("bistro"), async () => "bistro")
    ).toBe("bistro")
  })
})

describe("createMemoryStore", () => {
  test("forgets a key once it expires", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    try {
      const { store } = createMemoryStore()
      await store.set("bs:pairing:bistro", "hash", 1_000)

      vi.advanceTimersByTime(999)
      expect(await store.get("bs:pairing:bistro")).toBe("hash")
      vi.advanceTimersByTime(1)
      expect(await store.get("bs:pairing:bistro")).toBeNull()
      expect(await store.setIfAbsent("bs:pairing:bistro", "next")).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("createUpstashStore", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const stubUpstash = (answer: (command: unknown) => unknown, status = 200) => {
    const fetch = vi.fn(
      async (_url: string, init: RequestInit) =>
        new Response(JSON.stringify(answer(JSON.parse(String(init.body)))), {
          status,
        })
    )
    vi.stubGlobal("fetch", fetch)
    const store = createUpstashStore({ url: "https://kv.example", token: "t" })
    return { fetch, store }
  }

  test("claims with SET NX over the REST API", async () => {
    const { fetch, store } = stubUpstash((command) => ({
      result:
        JSON.stringify(command) === '["SET","bs:site:a","1","NX"]'
          ? "OK"
          : null,
    }))

    expect(await store.setIfAbsent("bs:site:a", "1")).toBe(true)
    expect(await store.setIfAbsent("bs:site:b", "1")).toBe(false)
    expect(await store.get("bs:site:b")).toBeNull()
    expect(fetch).toHaveBeenCalledWith(
      "https://kv.example",
      expect.objectContaining({
        method: "POST",
        headers: { authorization: "Bearer t" },
        body: '["SET","bs:site:a","1","NX"]',
      })
    )
  })

  test("locks with SET NX PX and expires a pairing code with SET PX", async () => {
    const { fetch, store } = stubUpstash(() => ({ result: "OK" }))

    expect(await store.setIfAbsent("bs:lock:a", "1", 30_000)).toBe(true)
    await store.set("bs:pairing:a", "hash", 604_800_000)
    await store.set("bs:content:a", "{}")
    expect(fetch.mock.calls.map(([, init]) => init.body)).toEqual([
      '["SET","bs:lock:a","1","NX","PX","30000"]',
      '["SET","bs:pairing:a","hash","PX","604800000"]',
      '["SET","bs:content:a","{}"]',
    ])
  })

  test("throws a typed error when Upstash answers an error", async () => {
    const { store } = stubUpstash(() => ({ error: "WRONGPASS" }), 401)

    await expect(store.get("bs:site:a")).rejects.toMatchObject({
      message: "Upstash GET failed.",
      cause: {
        type: "UpstashError",
        command: "GET",
        status: 401,
        responseBody: '{"error":"WRONGPASS"}',
      },
    })
  })

  test("throws a typed error for an answer of the wrong shape", async () => {
    const { store } = stubUpstash(() => ({ result: 5 }))

    await expect(store.get("bs:site:a")).rejects.toMatchObject({
      cause: { type: "UpstashError", command: "GET", status: 200 },
    })
  })
})
