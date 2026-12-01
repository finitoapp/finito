import { DateIso, testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type { FetchDep } from "../../deps.ts"
import {
  getBusinessSite,
  pairBusinessSite,
  publishSiteContent,
} from "./business-site-client.ts"
import type { SiteContent } from "./site-template-contract.ts"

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

describe("site api client", () => {
  const url = "https://sites.finito.fit/bistro"
  const manifest = {
    contract: 1,
    template: "basic",
    revision: "1",
    name: { en: "Basic" },
    fields: [{ key: "name", type: "text", label: { en: "Name" } }],
  }

  test("pairs with the code in the body and no token", async () => {
    const { deps, requests } = recordingFetch(() =>
      Response.json({ status: "paired", token: "t0ken", url, manifest })
    )
    await using run = testCreateRun(deps)

    expect(await run(pairBusinessSite({ url, code: "c0de" }))).toMatchObject({
      ok: true,
      value: { status: "paired", token: "t0ken", manifest },
    })
    expect(requests).toMatchObject([
      { url: `${url}/api/pair`, init: { method: "POST" } },
    ])
    expect(JSON.parse(String(requests[0]?.init?.body))).toEqual({
      code: "c0de",
    })
    expect(new Headers(requests[0]?.init?.headers).has("authorization")).toBe(
      false
    )
  })

  test("reads the site's state with the bearer token", async () => {
    const { deps, requests } = recordingFetch(() =>
      Response.json({ status: "active", url, manifest, contentVersion: null })
    )
    await using run = testCreateRun(deps)

    expect(await run(getBusinessSite({ url, token: "t0ken" }))).toMatchObject({
      ok: true,
      value: { status: "active", contentVersion: null },
    })
    expect(requests.map((request) => request.url)).toEqual([`${url}/api`])
    expect(requests[0]?.init?.method ?? "GET").toBe("GET")
    expect(new Headers(requests[0]?.init?.headers).get("authorization")).toBe(
      "Bearer t0ken"
    )
  })

  test("publishes the content with PUT and the bearer token", async () => {
    const version = DateIso.orThrow("2026-11-30T10:00:00.000Z")
    const content: SiteContent = {
      contract: 1,
      version,
      versions: { connection: version, offers: null, openingHours: null },
      published: true,
      values: { name: "Bistro" },
    }
    const { deps, requests } = recordingFetch(() =>
      Response.json({ status: "saved", manifestRevision: "1" })
    )
    await using run = testCreateRun(deps)

    expect(
      await run(publishSiteContent({ url, token: "t0ken", content }))
    ).toEqual({ ok: true, value: { status: "saved", manifestRevision: "1" } })
    expect(requests).toMatchObject([
      { url: `${url}/api/content`, init: { method: "PUT" } },
    ])
    expect(new Headers(requests[0]?.init?.headers).get("authorization")).toBe(
      "Bearer t0ken"
    )
    expect(JSON.parse(String(requests[0]?.init?.body))).toEqual(content)
  })

  test("reports a failing site and an answer outside the contract", async () => {
    await using failing = testCreateRun(
      recordingFetch(() => new Response("down", { status: 503 })).deps
    )
    expect(await failing(pairBusinessSite({ url, code: "c0de" }))).toEqual({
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
    expect(await unknown(pairBusinessSite({ url, code: "c0de" }))).toEqual({
      ok: false,
      error: expect.objectContaining({ type: "BusinessSiteResponseError" }),
    })
  })

  test("keeps the status of a refused push", async () => {
    await using run = testCreateRun(
      recordingFetch(() => new Response("bad token", { status: 401 })).deps
    )
    expect(
      await run(
        publishSiteContent({
          url,
          token: "revoked",
          content: {
            contract: 1,
            version: DateIso.orThrow("2026-11-30T10:00:00.000Z"),
            versions: {
              connection: DateIso.orThrow("2026-11-30T10:00:00.000Z"),
              offers: null,
              openingHours: null,
            },
            published: false,
            values: {},
          },
        })
      )
    ).toEqual({
      ok: false,
      error: expect.objectContaining({
        type: "BusinessSiteHttpError",
        status: 401,
      }),
    })
  })
})
