import type { SharedReadonlyOwner } from "@evolu/common"
import { afterEach, describe, expect, test, vi } from "vitest"
import {
  createJsonSiteRegistry,
  createStoreSiteRegistry,
  createUpstashStore,
} from "./site-registry"
import {
  createMemoryStore,
  createTestSiteOwner,
  testSlug,
  testUpdatedAt,
} from "./site-test-fixtures"

const setup = () => {
  const { store, entries } = createMemoryStore()
  const registry = createStoreSiteRegistry(store)
  const { claim } = registry
  if (claim === null) throw new Error("A store registry is writable.")
  /** Claims `slug` as read from the owner's row `minutes` after the start. */
  const claimAt = (owner: SharedReadonlyOwner, slug: string, minutes = 0) =>
    claim({ owner, slug: testSlug(slug), updatedAt: testUpdatedAt(minutes) })
  return { registry, claimAt, entries }
}

const pointer = (slug: string, minutes = 0) =>
  JSON.stringify({ slug, updatedAt: testUpdatedAt(minutes) })

describe("createStoreSiteRegistry", () => {
  test("claims a free slug for its owner", async () => {
    const { registry, claimAt, entries } = setup()
    const owner = createTestSiteOwner()

    expect(await claimAt(owner, "bistro")).toEqual({
      status: "registered",
      slug: "bistro",
      previousSlug: null,
    })
    expect(await registry.findOwner(testSlug("bistro"))).toEqual(owner)
    expect(await registry.findServedOwner(testSlug("bistro"))).toEqual(owner)
    expect(entries.get(`owner:${owner.id}`)).toBe(pointer("bistro"))
    expect(entries.has(`lock:${owner.id}`)).toBe(false)
  })

  test("first come, first served: a slug another owner holds is taken", async () => {
    const { registry, claimAt, entries } = setup()
    const first = createTestSiteOwner()
    const second = createTestSiteOwner()
    await claimAt(first, "bistro")

    expect(await claimAt(second, "bistro")).toEqual({ status: "taken" })
    expect(await registry.findOwner(testSlug("bistro"))).toEqual(first)
    expect(entries.has(`owner:${second.id}`)).toBe(false)
  })

  test("registering the same slug again is idempotent", async () => {
    const { claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    await claimAt(owner, "bistro")
    const before = new Map(entries)

    expect(await claimAt(owner, "bistro")).toEqual({
      status: "registered",
      slug: "bistro",
      previousSlug: null,
    })
    expect(entries).toEqual(before)
  })

  test("a slug change claims the new slug and releases the old one", async () => {
    const { registry, claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    await claimAt(owner, "bistro")

    expect(await claimAt(owner, "bistro-lipa", 1)).toEqual({
      status: "registered",
      slug: "bistro-lipa",
      previousSlug: "bistro",
    })
    expect(await registry.findOwner(testSlug("bistro-lipa"))).toEqual(owner)
    expect(await registry.findOwner(testSlug("bistro"))).toBeNull()
    expect(entries.get(`owner:${owner.id}`)).toBe(pointer("bistro-lipa", 1))
    expect(entries.size).toBe(2)
  })

  test("one site per owner: a taken new slug keeps the old one", async () => {
    const { registry, claimAt } = setup()
    const owner = createTestSiteOwner()
    const other = createTestSiteOwner()
    await claimAt(owner, "bistro")
    await claimAt(other, "kavarna")

    expect(await claimAt(owner, "kavarna", 1)).toEqual({ status: "taken" })
    expect(await registry.findServedOwner(testSlug("bistro"))).toEqual(owner)
    expect(await registry.findServedOwner(testSlug("kavarna"))).toEqual(other)
  })

  test("a slug change never releases an old slug someone else holds now", async () => {
    const { registry, claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    const other = createTestSiteOwner()
    await claimAt(owner, "bistro")
    // Deleted by hand, then someone else claims the freed slug.
    entries.delete("site:bistro")
    await claimAt(other, "bistro")

    await claimAt(owner, "bistro-lipa", 1)
    expect(await registry.findOwner(testSlug("bistro"))).toEqual(other)
  })

  test("a claim read from an older row than the registered one answers the newer slug and changes nothing", async () => {
    const { claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    await claimAt(owner, "old")
    await claimAt(owner, "fresh", 2)
    const before = new Map(entries)

    // A registration that read the relay before the slug change lands last.
    expect(await claimAt(owner, "old", 1)).toEqual({
      status: "registered",
      slug: "fresh",
      previousSlug: null,
    })
    expect(entries).toEqual(before)
  })

  test("claims of one owner started together run one at a time and leave one slug", async () => {
    for (const [first, second] of [
      [1, 2],
      [2, 1],
    ] as const) {
      const { registry, claimAt, entries } = setup()
      const owner = createTestSiteOwner()
      await claimAt(owner, "old")

      // Two registrations in flight, read before and after a second change.
      const answers = await Promise.all([
        claimAt(owner, "new-a", first),
        claimAt(owner, "new-b", second),
      ])

      const newest = first > second ? "new-a" : "new-b"
      expect(answers.map((answer) => answer.status)).toEqual([
        "registered",
        "registered",
      ])
      expect([...entries.keys()].sort()).toEqual(
        [`owner:${owner.id}`, `site:${newest}`].sort()
      )
      expect(await registry.findServedOwner(testSlug(newest))).toEqual(owner)
    }
  })

  test("a claim waits while another claim of the owner holds its lock", async () => {
    const { claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    entries.set(`lock:${owner.id}`, "1")
    setTimeout(() => entries.delete(`lock:${owner.id}`), 120)

    expect(await claimAt(owner, "bistro")).toMatchObject({
      status: "registered",
    })
  })

  test("a taken-down owner claims nothing, and its slug is not served", async () => {
    const { registry, claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    await claimAt(owner, "bistro")

    // The takedown: block the owner, free the slug.
    entries.set(`blocked:${owner.id}`, "1")
    expect(await registry.findServedOwner(testSlug("bistro"))).toBeNull()
    entries.delete("site:bistro")

    expect(await claimAt(owner, "bistro", 1)).toEqual({ status: "taken" })
    expect(await claimAt(owner, "bistro-lipa", 1)).toEqual({ status: "taken" })
    expect(entries.has("site:bistro")).toBe(false)
    expect(entries.has("site:bistro-lipa")).toBe(false)
    // Someone else may take the freed slug.
    expect(await claimAt(createTestSiteOwner(), "bistro", 2)).toMatchObject({
      status: "registered",
    })
  })

  test("serves a slug only while the owner's pointer names it", async () => {
    const { registry, claimAt, entries } = setup()
    const owner = createTestSiteOwner()
    await claimAt(owner, "bistro")
    // A slug the owner still holds but has moved away from.
    entries.set("site:bistro-old", entries.get("site:bistro") ?? "")

    expect(await registry.findOwner(testSlug("bistro-old"))).toEqual(owner)
    expect(await registry.findServedOwner(testSlug("bistro-old"))).toBeNull()
    expect(await registry.findServedOwner(testSlug("kavarna"))).toBeNull()
  })
})

describe("createJsonSiteRegistry", () => {
  test("finds the owners of its map and claims nothing", async () => {
    const owner = createTestSiteOwner()
    const registry = createJsonSiteRegistry({ bistro: owner })

    expect(await registry.findOwner(testSlug("bistro"))).toEqual(owner)
    expect(await registry.findServedOwner(testSlug("bistro"))).toEqual(owner)
    expect(await registry.findOwner(testSlug("kavarna"))).toBeNull()
    // Not an inherited property of the map object.
    expect(await registry.findOwner(testSlug("constructor"))).toBeNull()
    expect(registry.claim).toBeNull()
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
        JSON.stringify(command) === '["SET","site:a","1","NX"]' ? "OK" : null,
    }))

    expect(await store.setIfAbsent("site:a", "1")).toBe(true)
    expect(await store.setIfAbsent("site:b", "1")).toBe(false)
    expect(await store.get("site:b")).toBeNull()
    expect(fetch).toHaveBeenCalledWith(
      "https://kv.example",
      expect.objectContaining({
        method: "POST",
        headers: { authorization: "Bearer t" },
        body: '["SET","site:a","1","NX"]',
      })
    )
  })

  test("locks with SET NX PX", async () => {
    const { fetch, store } = stubUpstash(() => ({ result: "OK" }))

    expect(await store.setIfAbsent("lock:o", "1", 30_000)).toBe(true)
    expect(fetch.mock.calls[0]?.[1].body).toBe(
      '["SET","lock:o","1","NX","PX","30000"]'
    )
  })

  test("throws a typed error when Upstash answers an error", async () => {
    const { store } = stubUpstash(() => ({ error: "WRONGPASS" }), 401)

    await expect(store.get("site:a")).rejects.toMatchObject({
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

    await expect(store.get("site:a")).rejects.toMatchObject({
      cause: { type: "UpstashError", command: "GET", status: 200 },
    })
  })
})
