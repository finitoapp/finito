import { err, ok, type SharedReadonlyOwner } from "@evolu/common"
import {
  RegisterBusinessSiteAnswerSchema,
  SiteOwnerSchema,
  SiteSlugAvailabilitySchema,
} from "@payky/core/integrations/business-site/business-site-contract"
import type { ReadBusinessSiteError } from "@payky/core/runtime/business-site-reader"
import { describe, expect, test, vi } from "vitest"
import { z } from "zod"
import { answerSlugAvailability, registerSite, sitePreflight } from "./site-api"
import type { SiteDeps } from "./site-deps"
import {
  createJsonSiteRegistry,
  createStoreSiteRegistry,
} from "./site-registry"
import {
  createMemoryStore,
  createTestSiteOwner,
  testNoProductLibrary,
  testSiteRow,
  testSlug,
  testUpdatedAt,
} from "./site-test-fixtures"

const createDeps = (overrides: Partial<SiteDeps> = {}) => {
  const revalidatePath = vi.fn<(path: string) => void>()
  const { store, entries } = createMemoryStore()
  const deps: SiteDeps = {
    registry: createStoreSiteRegistry(store),
    readSite: async () => ok(testSiteRow()),
    readOffers: async () => ok({ offers: [], sections: [], lines: [] }),
    ...testNoProductLibrary,
    revalidatePath,
    corsOrigins: new Set(["https://app.finito.fit"]),
    ...overrides,
  }
  return { deps, revalidatePath, entries }
}

const registerRequest = (body: string) =>
  new Request("https://sites.finito.fit/api/sites", {
    method: "POST",
    headers: { origin: "https://app.finito.fit" },
    body,
  })

const ownerBody = (owner: SharedReadonlyOwner) =>
  JSON.stringify(z.encode(SiteOwnerSchema, owner))

/** Registers an owner and reads the answer as Finito's client does. */
const register = async (deps: SiteDeps, owner = createTestSiteOwner()) => {
  const response = await registerSite(registerRequest(ownerBody(owner)), deps)
  return response.status === 200
    ? RegisterBusinessSiteAnswerSchema.parse(await response.json())
    : response.status
}

const readFailure = (type: ReadBusinessSiteError["type"]) => async () =>
  err({ type, cause: null } as ReadBusinessSiteError)

describe("registerSite", () => {
  test("registers the slug read from the owner's data and revalidates its page", async () => {
    const { deps, revalidatePath } = createDeps()
    const owner = createTestSiteOwner()

    expect(await register(deps, owner)).toEqual({
      status: "registered",
      slug: "bistro",
      url: "https://sites.finito.fit/bistro",
    })
    expect(await deps.registry.findOwner(testSlug("bistro"))).toEqual(owner)
    expect(revalidatePath.mock.calls).toEqual([
      ["/s/bistro"],
      ["/s/bistro/menu"],
    ])
  })

  test("revalidates the old address too after a slug change", async () => {
    let row = testSiteRow()
    const { deps, revalidatePath } = createDeps({
      readSite: async () => ok(row),
    })
    const owner = createTestSiteOwner()
    await register(deps, owner)
    row = testSiteRow({
      slug: testSlug("bistro-lipa"),
      updatedAt: testUpdatedAt(1),
    })

    expect(await register(deps, owner)).toMatchObject({ slug: "bistro-lipa" })
    expect(revalidatePath.mock.calls.slice(2)).toEqual([
      ["/s/bistro-lipa"],
      ["/s/bistro-lipa/menu"],
      ["/s/bistro"],
      ["/s/bistro/menu"],
    ])
  })

  test("answers the registered slug to a registration read from an older row", async () => {
    let row = testSiteRow({ updatedAt: testUpdatedAt(2) })
    const { deps } = createDeps({ readSite: async () => ok(row) })
    const owner = createTestSiteOwner()
    await register(deps, owner)
    row = testSiteRow({ slug: testSlug("stary"), updatedAt: testUpdatedAt(1) })

    expect(await register(deps, owner)).toEqual({
      status: "registered",
      slug: "bistro",
      url: "https://sites.finito.fit/bistro",
    })
    expect(await deps.registry.findOwner(testSlug("stary"))).toBeNull()
  })

  test("answers reserved for a reserved slug in the owner's data", async () => {
    const { deps } = createDeps({
      readSite: async () => ok(testSiteRow({ slug: testSlug("admin") })),
    })

    expect(await register(deps)).toEqual({ status: "reserved", slug: "admin" })
    expect(await deps.registry.findOwner(testSlug("admin"))).toBeNull()
  })

  test("answers taken to an owner that was taken down", async () => {
    const { deps, entries } = createDeps()
    const owner = createTestSiteOwner()
    entries.set(`blocked:${owner.id}`, "1")

    expect(await register(deps, owner)).toEqual({
      status: "taken",
      slug: "bistro",
    })
    expect(await deps.registry.findOwner(testSlug("bistro"))).toBeNull()
  })

  test("answers notSynced while the relay holds no row of the owner", async () => {
    const { deps, revalidatePath } = createDeps({
      readSite: async () => ok(null),
    })

    expect(await register(deps)).toEqual({ status: "notSynced" })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  test("answers taken for a slug another owner holds", async () => {
    const { deps } = createDeps()
    await register(deps)

    expect(await register(deps)).toEqual({ status: "taken", slug: "bistro" })
  })

  test("answers invalid for a body that is no owner, or an owner the key does not read", async () => {
    const { deps } = createDeps()
    for (const body of [
      "",
      "not json",
      "{}",
      JSON.stringify({ ownerId: "x", encryptionKey: "y" }),
    ]) {
      const response = await registerSite(registerRequest(body), deps)
      expect(await response.json(), body).toEqual({ status: "invalid" })
    }

    expect(
      await register(
        createDeps({ readSite: readFailure("BusinessSiteDataError") }).deps
      )
    ).toEqual({ status: "invalid" })
  })

  test("answers 503, not a contract answer, when the relay fails", async () => {
    for (const type of ["BusinessSiteRelayError", "TimeoutError"] as const)
      expect(
        await register(createDeps({ readSite: readFailure(type) }).deps)
      ).toBe(503)
  })

  test("answers 503 when no writable registry is configured", async () => {
    const readSite = vi.fn(async () => ok(testSiteRow()))
    const { deps } = createDeps({
      registry: createJsonSiteRegistry({}),
      readSite,
    })

    expect(await register(deps)).toBe(503)
    expect(readSite).not.toHaveBeenCalled()
  })

  test("allows the configured origins only", async () => {
    const { deps } = createDeps()
    const response = await registerSite(
      registerRequest(ownerBody(createTestSiteOwner())),
      deps
    )
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://app.finito.fit"
    )

    const preflight = (origin: string) =>
      sitePreflight(
        new Request("https://sites.finito.fit/api/sites", {
          method: "OPTIONS",
          headers: { origin },
        }),
        deps
      )
    const allowed = preflight("https://app.finito.fit")
    expect(allowed.status).toBe(204)
    expect(allowed.headers.get("access-control-allow-origin")).toBe(
      "https://app.finito.fit"
    )
    expect(allowed.headers.get("access-control-allow-methods")).toContain(
      "POST"
    )
    expect(
      preflight("https://evil.example").headers.get(
        "access-control-allow-origin"
      )
    ).toBeNull()
  })
})

describe("answerSlugAvailability", () => {
  test("answers available, taken, reserved or invalid", async () => {
    const { deps } = createDeps()
    await register(deps)
    const availability = async (slug: string) =>
      SiteSlugAvailabilitySchema.parse(
        await (
          await answerSlugAvailability(
            new Request(`https://sites.finito.fit/api/sites/${slug}`),
            slug,
            deps
          )
        ).json()
      ).status

    expect(await availability("kavarna")).toBe("available")
    expect(await availability("bistro")).toBe("taken")
    expect(await availability("admin")).toBe("reserved")
    expect(await availability("A")).toBe("invalid")
  })
})
