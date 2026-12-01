import {
  BusinessSiteStateSchema,
  PairBusinessSiteAnswerSchema,
  PublishSiteContentAnswerSchema,
  parsePairingLink,
  type SiteContent,
} from "@payky/core/integrations/business-site/site-template-contract"
import { afterEach, describe, expect, test, vi } from "vitest"
import { basicTemplate } from "../templates/basic/basic-template"
import { createSite } from "./admin-api"
import {
  answerSiteState,
  pairSite,
  publishContent,
  siteApiPreflight,
} from "./site-api"
import { secretHash } from "./site-auth"
import type { SiteDeps } from "./site-deps"
import {
  createTestDeps,
  testAdminToken,
  testBasicValues,
  testContent,
  testOffer,
  testSlug,
  testVersion,
  testVersionsAt,
} from "./site-test-fixtures"

const origin = "https://app.finito.fit"

/** A request to a site API endpoint, as the proxy hands it on. */
const siteRequest = (
  slug: string,
  endpoint: string,
  init: RequestInit & { readonly token?: string } = {}
) =>
  new Request(`https://sites.finito.fit/api/sites/${slug}${endpoint}`, {
    ...init,
    headers: {
      origin,
      ...(init.token === undefined
        ? {}
        : { authorization: `Bearer ${init.token}` }),
    },
  })

/** Creates a site over the admin API and answers its pairing code. */
const createTestSite = async (deps: SiteDeps, slug = "bistro") => {
  const response = await createSite(
    new Request("https://sites.finito.fit/api/admin/sites", {
      method: "POST",
      headers: { authorization: `Bearer ${testAdminToken}` },
      body: JSON.stringify({ slug, template: "basic" }),
    }),
    deps
  )
  const answer = await response.json()
  const link = parsePairingLink(answer.pairingUrl, "https://sites.finito.fit")
  if (!link.ok) throw new Error(link.error)
  return link.value.code
}

/** Pairs as Finito's client does, and reads the answer. */
const pair = async (deps: SiteDeps, slug: string, code: unknown) => {
  const response = await pairSite(
    siteRequest(slug, "/pair", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
    slug,
    deps
  )
  return response.status === 200
    ? PairBusinessSiteAnswerSchema.parse(await response.json())
    : response.status
}

/** Pairs with a code known to work and answers the token. */
const pairToken = async (deps: SiteDeps, slug: string, code: string) => {
  const answer = await pair(deps, slug, code)
  if (typeof answer === "number" || answer.status !== "paired")
    throw new Error("Not paired.")
  return answer.token
}

/** A created and paired site, and its token. */
const connectTestSite = async (deps: SiteDeps, slug = "bistro") =>
  pairToken(deps, slug, await createTestSite(deps, slug))

const getState = async (deps: SiteDeps, slug: string, token?: string) => {
  const response = await answerSiteState(
    siteRequest(slug, "", { token }),
    slug,
    deps
  )
  return response.status === 200
    ? BusinessSiteStateSchema.parse(await response.json())
    : response.status
}

const publishBody = async (
  deps: SiteDeps,
  slug: string,
  token: string | undefined,
  body: string
) => {
  const response = await publishContent(
    siteRequest(slug, "/content", { method: "PUT", token, body }),
    slug,
    deps
  )
  return response.status === 200
    ? PublishSiteContentAnswerSchema.parse(await response.json())
    : response.status
}

const publish = (
  deps: SiteDeps,
  slug: string,
  token: string | undefined,
  content: SiteContent = testContent(testBasicValues)
) => publishBody(deps, slug, token, JSON.stringify(content))

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("pairSite", () => {
  test("trades the pairing code once for a token and the template's manifest", async () => {
    const { deps, entries } = createTestDeps()
    const code = await createTestSite(deps)
    const answer = await pair(deps, "bistro", code)

    expect(answer).toEqual({
      status: "paired",
      token: expect.stringMatching(/^[\w-]{43}$/u),
      url: "https://sites.finito.fit/bistro",
      manifest: basicTemplate.manifest,
    })
    if (typeof answer === "number" || answer.status !== "paired")
      throw new Error("Not paired.")
    expect(JSON.parse(entries.get("bs:site:bistro") ?? "")).toMatchObject({
      tokenHash: secretHash(answer.token),
    })
    expect(entries.has("bs:pairing:bistro")).toBe(false)
    expect(entries.has("bs:lock:bistro")).toBe(false)

    expect(await pair(deps, "bistro", code)).toEqual({ status: "invalid" })
    expect(await getState(deps, "bistro", answer.token)).toMatchObject({
      status: "active",
    })
  })

  test("answers invalid for a wrong or expired code, another site's code, or a malformed request", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    const { deps } = createTestDeps()
    const code = await createTestSite(deps)
    const otherCode = await createTestSite(deps, "kavarna")

    for (const [slug, wrong] of [
      ["bistro", `${code.slice(0, -1)}${code.endsWith("A") ? "B" : "A"}`],
      ["bistro", otherCode],
      ["bistro", ""],
      ["bistro", 5],
      ["kavarna-lipa", code],
      ["Bistro", code],
    ] as const)
      expect(await pair(deps, slug, wrong), `${slug} ${wrong}`).toEqual({
        status: "invalid",
      })

    // A week to hand the link over.
    vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000)
    expect(await pair(deps, "bistro", code)).toEqual({ status: "invalid" })
  })

  test("answers a wrong code without taking the site's lock, so it holds up no push", async () => {
    const { deps } = createTestDeps()
    const code = await createTestSite(deps)
    if (deps.store === null) throw new Error("No store.")
    const withSiteLock = vi.spyOn(deps.store, "withSiteLock")

    expect(await pair(deps, "bistro", `${code}x`)).toEqual({
      status: "invalid",
    })
    expect(await pair(deps, "kavarna", code)).toEqual({ status: "invalid" })
    expect(withSiteLock).not.toHaveBeenCalled()

    expect(await pair(deps, "bistro", code)).toMatchObject({
      status: "paired",
    })
    expect(withSiteLock).toHaveBeenCalledOnce()
  })

  test("pairing again with a new code revokes the previous token", async () => {
    const { deps, entries } = createTestDeps()
    const first = await connectTestSite(deps)
    // A new pairing link, made by hand.
    entries.set("bs:pairing:bistro", secretHash("new-code"))

    const second = await pairToken(deps, "bistro", "new-code")

    expect(second).not.toBe(first)
    expect(await getState(deps, "bistro", first)).toBe(401)
    expect(await publish(deps, "bistro", first)).toBe(401)
    expect(await getState(deps, "bistro", second)).toMatchObject({
      status: "active",
    })
  })

  test("a site taken down cannot pair", async () => {
    const { deps, entries } = createTestDeps()
    const code = await createTestSite(deps)
    entries.set("bs:blocked:bistro", "1")

    expect(await pair(deps, "bistro", code)).toEqual({ status: "invalid" })
    expect(JSON.parse(entries.get("bs:site:bistro") ?? "")).toMatchObject({
      tokenHash: null,
    })
  })
})

describe("answerSiteState", () => {
  test("answers the site's status, manifest and the version it holds", async () => {
    const { deps, entries } = createTestDeps()
    const token = await connectTestSite(deps)

    expect(await getState(deps, "bistro", token)).toEqual({
      status: "active",
      url: "https://sites.finito.fit/bistro",
      manifest: basicTemplate.manifest,
      contentVersion: null,
    })
    await publish(
      deps,
      "bistro",
      token,
      testContent(testBasicValues, testVersionsAt(5))
    )
    expect(await getState(deps, "bistro", token)).toMatchObject({
      status: "active",
      contentVersion: testVersion(5),
    })

    entries.set("bs:blocked:bistro", "1")
    expect(await getState(deps, "bistro", token)).toMatchObject({
      status: "blocked",
    })
  })

  test("a token works for its own site only, and the admin token for none", async () => {
    const { deps, entries } = createTestDeps()
    const bistro = await connectTestSite(deps)
    const kavarna = await connectTestSite(deps, "kavarna")
    // A site created but never paired holds no token at all.
    await createTestSite(deps, "pekarna")

    for (const [slug, token] of [
      ["bistro", kavarna],
      ["kavarna", bistro],
      ["pekarna", bistro],
      ["bistro", testAdminToken],
      ["bistro", undefined],
      ["bistro", ""],
      ["bistr", bistro],
      ["Bistro", bistro],
    ] as const) {
      expect(await getState(deps, slug, token), `${slug} ${token}`).toBe(401)
      expect(await publish(deps, slug, token), `${slug} ${token}`).toBe(401)
    }
    expect(entries.has("bs:content:bistro")).toBe(false)
    expect(entries.has("bs:content:kavarna")).toBe(false)
  })
})

describe("publishContent", () => {
  test("stores a push the manifest takes and revalidates every page of the template", async () => {
    const { deps, entries, revalidatePath } = createTestDeps()
    const token = await connectTestSite(deps)

    expect(await publish(deps, "bistro", token)).toEqual({
      status: "saved",
      manifestRevision: basicTemplate.manifest.revision,
    })
    expect(revalidatePath.mock.calls).toEqual([
      ["/s/bistro"],
      ["/s/bistro/menu"],
    ])
    expect(JSON.parse(entries.get("bs:content:bistro") ?? "")).toEqual({
      version: testVersion(),
      content: JSON.parse(JSON.stringify(testContent(testBasicValues))),
    })
  })

  test("reads a field the push leaves out as null, and drops a key the manifest does not have", async () => {
    const { deps } = createTestDeps()
    const token = await connectTestSite(deps)

    await publish(
      deps,
      "bistro",
      token,
      testContent({ name: "Bistro", unknown: "x" })
    )

    const stored = await deps.store?.readContent(testSlug("bistro"))
    expect(stored?.content.values).toEqual({
      ...Object.fromEntries(
        basicTemplate.manifest.fields.map((field) => [field.key, null])
      ),
      name: "Bistro",
    })
  })

  test("refuses a version older than the stored one, and takes an equal or a newer one", async () => {
    const { deps, revalidatePath } = createTestDeps()
    const token = await connectTestSite(deps)
    const at = (minutes: number, name: string) =>
      testContent({ name }, testVersionsAt(minutes))
    const revision = basicTemplate.manifest.revision

    expect(await publish(deps, "bistro", token, at(5, "Five"))).toEqual({
      status: "saved",
      manifestRevision: revision,
    })
    expect(await publish(deps, "bistro", token, at(4, "Four"))).toEqual({
      status: "stale",
      manifestRevision: revision,
    })
    expect(await publish(deps, "bistro", token, at(5, "Five again"))).toEqual({
      status: "saved",
      manifestRevision: revision,
    })
    expect(await publish(deps, "bistro", token, at(6, "Six"))).toEqual({
      status: "saved",
      manifestRevision: revision,
    })
    // A stale push revalidates nothing.
    expect(revalidatePath).toHaveBeenCalledTimes(6)
  })

  test("refuses a push older than the stored one in any part, even at the same latest version", async () => {
    const { deps } = createTestDeps()
    const token = await connectTestSite(deps)
    const revision = basicTemplate.manifest.revision
    const stored = testVersionsAt(5)
    const push = (
      name: string,
      versions: SiteContent["versions"],
      version = stored.version
    ) =>
      publish(
        deps,
        "bistro",
        token,
        testContent({ name }, { version, versions })
      )

    // A site with no content takes a push with no offers or hours yet.
    expect(
      await push("First", {
        connection: testVersion(1),
        offers: null,
        openingHours: null,
      })
    ).toEqual({ status: "saved", manifestRevision: revision })
    expect(await push("Stored", stored.versions)).toEqual({
      status: "saved",
      manifestRevision: revision,
    })

    // A device that synced the connection but not yet the offers or the hours.
    for (const versions of [
      { ...stored.versions, offers: null },
      { ...stored.versions, openingHours: testVersion(4) },
    ])
      expect(await push("Lagging", versions)).toEqual({
        status: "stale",
        manifestRevision: revision,
      })
    // A newer form does not make up for older offers.
    expect(
      await push(
        "Newer form",
        {
          ...stored.versions,
          connection: testVersion(6),
          offers: testVersion(4),
        },
        testVersion(6)
      )
    ).toEqual({ status: "stale", manifestRevision: revision })
    expect(
      (await deps.store?.readContent(testSlug("bistro")))?.content.values.name
    ).toBe("Stored")

    expect(await push("Same", stored.versions)).toEqual({
      status: "saved",
      manifestRevision: revision,
    })
    expect(
      (await deps.store?.readContent(testSlug("bistro")))?.content.values.name
    ).toBe("Same")
  })

  test("pushes started together are stored one at a time, the newest kept", async () => {
    for (const order of [
      [1, 2],
      [2, 1],
    ] as const) {
      const { deps } = createTestDeps()
      const token = await connectTestSite(deps)

      const answers = await Promise.all(
        order.map((minutes) =>
          publish(
            deps,
            "bistro",
            token,
            testContent({ name: `${minutes}` }, testVersionsAt(minutes))
          )
        )
      )

      for (const answer of answers)
        expect(answer).toMatchObject({
          status: expect.stringMatching(/^(?:saved|stale)$/u),
        })
      expect(await getState(deps, "bistro", token)).toMatchObject({
        contentVersion: testVersion(2),
      })
    }
  })

  test("answers 413 above the size limit and 422 for a push the manifest refuses", async () => {
    const { deps, entries } = createTestDeps()
    const token = await connectTestSite(deps)
    const content = testContent(testBasicValues)
    const withValues = (values: Record<string, unknown>) =>
      JSON.stringify({ ...content, values })

    expect(
      await publishBody(deps, "bistro", token, "x".repeat(256 * 1024 + 1))
    ).toBe(413)
    // Bytes, not characters.
    expect(
      await publish(
        deps,
        "bistro",
        token,
        testContent({ about: "ž".repeat(128 * 1024) })
      )
    ).toBe(413)
    for (const body of [
      "",
      "not json",
      JSON.stringify({ ...content, contract: 2 }),
      JSON.stringify({ ...content, version: "yesterday" }),
      JSON.stringify({ ...content, published: "yes" }),
      withValues({ name: 5 }),
      withValues({ tagline: "x".repeat(121) }),
      withValues({ email: "not an email" }),
      withValues({ instagram: "javascript:alert(1)" }),
      withValues({ colorScheme: "pink" }),
      withValues({ showMap: "yes" }),
      withValues({ menu: "Polední menu" }),
      // Beyond the latest instant a JavaScript Date holds.
      withValues({ menu: { ...testOffer(), validTo: 8_640_000_000_000_001 } }),
      withValues({ hours: { week: {} } }),
    ])
      expect(await publishBody(deps, "bistro", token, body), body).toBe(422)
    expect(entries.has("bs:content:bistro")).toBe(false)
  })

  test("takes no push for a site taken down", async () => {
    const { deps, entries, revalidatePath } = createTestDeps()
    const token = await connectTestSite(deps)
    entries.set("bs:blocked:bistro", "1")

    expect(await publish(deps, "bistro", token)).toEqual({ status: "blocked" })
    expect(entries.has("bs:content:bistro")).toBe(false)
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe("the site API", () => {
  test("allows the configured origins only, for every method it takes", async () => {
    const { deps } = createTestDeps()
    const token = await connectTestSite(deps)
    const response = await answerSiteState(
      siteRequest("bistro", "", { token }),
      "bistro",
      deps
    )
    expect(response.headers.get("access-control-allow-origin")).toBe(origin)
    expect(response.headers.get("cache-control")).toBe("no-store")

    const preflight = (from: string) =>
      siteApiPreflight(
        new Request("https://sites.finito.fit/api/sites/bistro/content", {
          method: "OPTIONS",
          headers: { origin: from },
        }),
        deps
      )
    const allowed = preflight(origin)
    expect(allowed.status).toBe(204)
    expect(allowed.headers.get("access-control-allow-origin")).toBe(origin)
    expect(allowed.headers.get("access-control-allow-methods")).toBe(
      "GET, POST, PUT, OPTIONS"
    )
    expect(allowed.headers.get("access-control-allow-headers")).toBe(
      "authorization, content-type"
    )
    expect(
      preflight("https://evil.example").headers.get(
        "access-control-allow-origin"
      )
    ).toBeNull()
  })

  test("answers 503 when the store fails or none is configured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    const { deps } = createTestDeps()
    const code = await createTestSite(deps)
    const failing: SiteDeps = {
      ...deps,
      store:
        deps.store === null
          ? null
          : {
              ...deps.store,
              readSite: async () => {
                throw new Error("Upstash GET failed.")
              },
            },
    }

    expect(await pair(failing, "bistro", code)).toBe(503)
    expect(await getState(failing, "bistro", "token")).toBe(503)
    expect(await publish(failing, "bistro", "token")).toBe(503)
    const unconfigured = createTestDeps({ store: null }).deps
    expect(await pair(unconfigured, "bistro", code)).toBe(503)
    expect(await getState(unconfigured, "bistro", "token")).toBe(503)
  })
})
