import { createSharedReadonlyOwner, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import type { FetchDep } from "../../deps.ts"
import { deriveBusinessSiteOwner } from "../../modules/business-site/business-site-owner.ts"
import { MasterKey } from "../../modules/shared/key-derivation.ts"
import { checkSiteSlug, registerBusinessSite } from "./business-site-client.ts"
import { SiteOwnerSchema } from "./business-site-contract.ts"

const owner = createSharedReadonlyOwner(
  deriveBusinessSiteOwner(MasterKey("000102030405060708090a0b0c0d0e0f"))
)
const baseUrl = "https://sites.finito.fit"

const recordingFetch = (answer: () => Response) => {
  const requests: Array<{ url: string; init: RequestInit | undefined }> = []
  const deps = {
    fetch: async (input, init) => {
      requests.push({ url: String(input), init })
      return answer()
    },
  } satisfies FetchDep
  return { deps, requests }
}

describe("site owner on the wire", () => {
  test("carries the readonly half as its id and base64url key, and back", () => {
    const wire = z.encode(SiteOwnerSchema, owner)

    expect(wire).toEqual({
      ownerId: owner.id,
      encryptionKey: expect.stringMatching(/^[\w-]{43}$/u),
    })
    expect(z.decode(SiteOwnerSchema, wire)).toEqual(owner)
  })

  test.each([
    ["a malformed owner id", { ownerId: "not an id" }],
    ["a short key", { encryptionKey: "AAEC_w" }],
    ["a key that is not base64url", { encryptionKey: "+".repeat(43) }],
  ])("refuses %s", (_case, change) => {
    const wire = { ...z.encode(SiteOwnerSchema, owner), ...change }
    expect(z.safeDecode(SiteOwnerSchema, wire).success).toBe(false)
  })
})

describe("business site client", () => {
  test("registers the readonly owner and reads the answer", async () => {
    const { deps, requests } = recordingFetch(() =>
      Response.json({
        status: "registered",
        slug: "bistro",
        url: "https://sites.finito.fit/bistro",
      })
    )
    await using run = testCreateRun(deps)

    expect(await run(registerBusinessSite({ baseUrl, owner }))).toEqual({
      ok: true,
      value: {
        status: "registered",
        slug: "bistro",
        url: "https://sites.finito.fit/bistro",
      },
    })
    expect(requests).toMatchObject([
      { url: "https://sites.finito.fit/api/sites", init: { method: "POST" } },
    ])
    expect(JSON.parse(String(requests[0]?.init?.body))).toEqual(
      z.encode(SiteOwnerSchema, owner)
    )
  })

  test("checks a slug, encoded into the path", async () => {
    const { deps, requests } = recordingFetch(() =>
      Response.json({ status: "available" })
    )
    await using run = testCreateRun(deps)

    expect(await run(checkSiteSlug({ baseUrl, slug: "u lípy" }))).toEqual({
      ok: true,
      value: { status: "available" },
    })
    expect(requests.map((request) => request.url)).toEqual([
      "https://sites.finito.fit/api/sites/u%20l%C3%ADpy",
    ])
  })

  test("reports a failing site and an answer outside the contract", async () => {
    await using failing = testCreateRun(
      recordingFetch(() => new Response("down", { status: 503 })).deps
    )
    expect(await failing(registerBusinessSite({ baseUrl, owner }))).toEqual({
      ok: false,
      error: expect.objectContaining({
        type: "BusinessSiteHttpError",
        status: 503,
        responseBody: "down",
      }),
    })

    await using unknown = testCreateRun(
      recordingFetch(() => Response.json({ status: "maybe" })).deps
    )
    expect(await unknown(registerBusinessSite({ baseUrl, owner }))).toEqual({
      ok: false,
      error: expect.objectContaining({ type: "BusinessSiteResponseError" }),
    })
  })
})
