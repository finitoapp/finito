import { CreateBusinessSiteAnswerSchema } from "@payky/core/integrations/business-site/site-admin-contract"
import { parsePairingLink } from "@payky/core/integrations/business-site/site-template-contract"
import { afterEach, describe, expect, test, vi } from "vitest"
import { createSite } from "./admin-api"
import { secretHash } from "./site-auth"
import type { SiteDeps } from "./site-deps"
import { createTestDeps, testAdminToken } from "./site-test-fixtures"

const createRequest = (
  body: unknown,
  {
    token = testAdminToken,
    url = "https://sites.finito.fit/api/admin/sites",
  }: { readonly token?: string | null; readonly url?: string } = {}
) =>
  new Request(url, {
    method: "POST",
    headers: token === null ? {} : { authorization: `Bearer ${token}` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })

/** Creates a site as the admin's curl does, and reads the answer. */
const create = async (
  deps: SiteDeps,
  body: unknown = { slug: "bistro", template: "basic" },
  options?: Parameters<typeof createRequest>[1]
) => {
  const response = await createSite(createRequest(body, options), deps)
  return response.status === 200
    ? CreateBusinessSiteAnswerSchema.parse(await response.json())
    : response.status
}

describe("createSite", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test("refuses a missing or wrong admin token, and every token while none is set", async () => {
    const { deps, entries } = createTestDeps()

    expect(await create(deps, undefined, { token: null })).toBe(401)
    expect(await create(deps, undefined, { token: "x" })).toBe(401)
    expect(await create(deps, undefined, { token: `${testAdminToken}x` })).toBe(
      401
    )
    expect(
      await create(createTestDeps({ adminToken: undefined }).deps, undefined)
    ).toBe(401)
    expect(entries.size).toBe(0)
  })

  test("claims the slug and answers the site's URL and its first pairing link", async () => {
    const { deps, entries } = createTestDeps()
    const answer = await create(deps)

    expect(answer).toMatchObject({
      status: "created",
      url: "https://sites.finito.fit/bistro",
    })
    if (typeof answer === "number" || answer.status !== "created")
      throw new Error("Not created.")
    // Finito reads the link as it is handed out.
    const link = parsePairingLink(answer.pairingUrl, "https://sites.finito.fit")
    if (!link.ok) throw new Error(link.error)
    expect(link.value).toMatchObject({
      url: "https://sites.finito.fit/bistro",
      slug: "bistro",
    })
    expect(link.value.code).toMatch(/^[\w-]{43}$/u)
    expect(entries.get("bs:pairing:bistro")).toBe(secretHash(link.value.code))
    expect(JSON.parse(entries.get("bs:site:bistro") ?? "")).toMatchObject({
      template: "basic",
      tokenHash: null,
    })
    // A hash only: the code itself is nowhere in the store.
    expect([...entries.values()].join()).not.toContain(link.value.code)
  })

  test("answers taken for a slug a site holds, changing nothing", async () => {
    const { deps, entries } = createTestDeps()
    await create(deps)
    const before = new Map(entries)

    expect(await create(deps)).toEqual({ status: "taken" })
    expect(entries).toEqual(before)
  })

  test("answers reserved or invalid for a slug no site may take, a malformed body or an unknown template", async () => {
    const { deps, entries } = createTestDeps()

    expect(await create(deps, { slug: "admin", template: "basic" })).toEqual({
      status: "reserved",
    })
    for (const body of [
      "",
      "not json",
      {},
      { slug: "bistro" },
      { slug: "Bistro", template: "basic" },
      { slug: "ab", template: "basic" },
      { slug: "bistro", template: "fancy" },
      { slug: "bistro", template: "constructor" },
    ])
      expect(await create(deps, body), JSON.stringify(body)).toEqual({
        status: "invalid",
      })
    expect(entries.size).toBe(0)
  })

  test("links a site on the request's own host outside production", async () => {
    const { deps } = createTestDeps({ isProduction: false })

    expect(
      await create(deps, undefined, {
        url: "http://localhost:3000/api/admin/sites",
      })
    ).toMatchObject({
      url: "http://localhost:3000/bistro",
      pairingUrl: expect.stringMatching(
        /^http:\/\/localhost:3000\/bistro#pair=[\w-]{43}$/u
      ),
    })
  })

  test("answers 503 when the store fails or none is configured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    const { deps } = createTestDeps()
    const failing: SiteDeps = {
      ...deps,
      store:
        deps.store === null
          ? null
          : {
              ...deps.store,
              createSite: async () => {
                throw new Error("Upstash SET failed.")
              },
            },
    }

    expect(await create(failing)).toBe(503)
    expect(await create(createTestDeps({ store: null }).deps)).toBe(503)
  })
})
