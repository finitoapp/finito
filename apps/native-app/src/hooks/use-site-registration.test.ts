import { createTime, testCreateRun } from "@evolu/common"
import type { FetchDep } from "@payky/core/deps"
import { deriveBusinessSiteOwner } from "@payky/core/modules/business-site/business-site-owner"
import { MasterKey } from "@payky/core/modules/shared/key-derivation"
import { describe, expect, test, vi } from "vitest"
import { registerSavedSite } from "./use-site-registration.ts"

// The query half reads the app's run, which loads native modules.
vi.mock("./use-app-run.ts", () => ({ useAppRun: () => () => ({}) }))
vi.mock("../core/native-env.ts", () => ({ nativeEnv: {} }))

const owner = deriveBusinessSiteOwner(
  MasterKey("000102030405060708090a0b0c0d0e0f")
)
const baseUrl = "https://sites.finito.fit"

/** Answers each registration with the next of `answers`, the last one for good. */
const answering = (...answers: ReadonlyArray<unknown>) => {
  let calls = 0
  const deps = {
    // Real timers, with the waits below kept to a millisecond.
    time: createTime(),
    fetch: async () => {
      const answer = answers[Math.min(calls, answers.length - 1)]
      calls += 1
      return Response.json(answer)
    },
  } satisfies FetchDep & Record<string, unknown>
  return { deps, calls: () => calls }
}

const register = async (
  slug: string,
  ...answers: ReadonlyArray<unknown>
): Promise<{ readonly result: unknown; readonly calls: number }> => {
  const fake = answering(...answers)
  await using run = testCreateRun(fake.deps)
  const result = await run(
    registerSavedSite({ baseUrl, owner, slug, waits: ["1ms", "1ms", "1ms"] })
  )
  return { result, calls: fake.calls() }
}

const live = {
  status: "registered",
  slug: "bistro",
  url: "https://sites.finito.fit/bistro",
}

describe("registering a saved site", () => {
  test("is live at once when the relay already holds the save", async () => {
    expect(await register("bistro", live)).toEqual({
      result: {
        ok: true,
        value: { status: "live", url: "https://sites.finito.fit/bistro" },
      },
      calls: 1,
    })
  })

  test("asks again while the relay has not got the save", async () => {
    expect(
      await register(
        "bistro",
        { status: "notSynced" },
        { status: "notSynced" },
        live
      )
    ).toMatchObject({
      result: { ok: true, value: { status: "live" } },
      calls: 3,
    })
  })

  test("takes an answer about the previous slug for a save not synced yet", async () => {
    expect(
      await register(
        "bistro",
        { ...live, slug: "old-name", url: "https://sites.finito.fit/old-name" },
        { status: "taken", slug: "old-name" },
        live
      )
    ).toMatchObject({
      result: { ok: true, value: { status: "live" } },
      calls: 3,
    })
  })

  test("waits for sync once every try is spent", async () => {
    expect(await register("bistro", { status: "notSynced" })).toEqual({
      result: { ok: true, value: { status: "waitingForSync" } },
      calls: 4,
    })
  })

  test.each([
    ["taken", { status: "taken", slug: "bistro" }],
    ["reserved", { status: "reserved", slug: "bistro" }],
    ["invalid", { status: "invalid" }],
  ])("stops at %s", async (status, answer) => {
    expect(await register("bistro", answer)).toEqual({
      result: { ok: true, value: { status } },
      calls: 1,
    })
  })

  test("passes on a failed request", async () => {
    const fake = answering(live)
    const deps = {
      ...fake.deps,
      fetch: async () => new Response("down", { status: 503 }),
    }
    await using run = testCreateRun(deps)
    expect(
      await run(registerSavedSite({ baseUrl, owner, slug: "bistro" }))
    ).toMatchObject({ ok: false, error: { type: "BusinessSiteHttpError" } })
  })
})
