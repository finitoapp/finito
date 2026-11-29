import {
  type CreateSqliteDriver,
  createRandom,
  createRun,
  createSharedReadonlyOwner,
  createWebSocket,
  Port,
  RelayUrl,
  testCreateRun,
} from "@evolu/common"
import {
  createNodeJsSqliteDriver,
  createRelay,
  createTimingSafeEqual,
} from "@evolu/nodejs"
import { describe, expect, test } from "vitest"
import { createTestAppEvolu } from "../evolu/client.ts"
import { saveBusinessSite } from "../modules/business-site/business-site-actions.ts"
import {
  businessSiteTransports,
  deriveBusinessSiteOwner,
} from "../modules/business-site/business-site-owner.ts"
import { SiteSlugSchema } from "../modules/business-site/business-site-types.ts"
import { createMasterKey } from "../modules/shared/key-derivation.ts"
import { NonEmptyString255 } from "../modules/shared/schema.ts"
import { readBusinessSite } from "./business-site-reader.ts"
import { setupRunWithEvoluDeps } from "./node-evolu.ts"

/** Evolu's own relay, in process and in memory, on a free port. */
const startRelay = async () => {
  await using stack = new AsyncDisposableStack()
  const run = stack.use(
    createRun({
      createSqliteDriver: ((name) =>
        createNodeJsSqliteDriver(name, {
          mode: "memory",
        })) satisfies CreateSqliteDriver,
      random: createRandom(),
      timingSafeEqual: createTimingSafeEqual(),
    })
  )
  const relay = stack.use(
    await run.ok(
      createRelay({ port: Port.orThrow(0), isOwnerWithinQuota: () => true })
    )
  )
  const disposables = stack.move()
  return {
    url: RelayUrl.orThrow(`ws://127.0.0.1:${relay.port}/`),
    [Symbol.asyncDispose]: () => disposables.disposeAsync(),
  }
}

/** An app Evolu on real sockets that saves the site of a fresh account. */
const saveSite = async (relayUrl: RelayUrl) => {
  await using stack = new AsyncDisposableStack()
  const env = stack.use(
    await setupRunWithEvoluDeps("memory", { createWebSocket })
  )
  const evolu = stack.use(await env.run.ok(createTestAppEvolu()))
  const owner = deriveBusinessSiteOwner(createMasterKey())
  stack.defer(evolu.useOwner(owner, businessSiteTransports(owner.id, relayUrl)))
  const run = stack.use(testCreateRun({ evolu }))
  const save = (slug: string) =>
    run.ok(
      saveBusinessSite({
        owner,
        slug: SiteSlugSchema.parse(slug),
        published: true,
        name: NonEmptyString255("Bistro Lípa"),
        description: null,
        address: NonEmptyString255("Lipová 1, Praha"),
        phone: null,
        email: null,
        openingHours: NonEmptyString255("Po–Pá 8–18"),
      })
    )
  await save("bistro")
  const disposables = stack.move()
  return {
    readonlyOwner: createSharedReadonlyOwner(owner),
    save,
    [Symbol.asyncDispose]: () => disposables.disposeAsync(),
  }
}

const expectedRow = {
  slug: "bistro",
  published: 1,
  name: "Bistro Lípa",
  description: null,
  address: "Lipová 1, Praha",
  phone: null,
  email: null,
  openingHours: "Po–Pá 8–18",
}

describe("readBusinessSite", () => {
  test("reads the row a site owner wrote through its readonly half", async () => {
    await using relay = await startRelay()
    await using site = await saveSite(relay.url)
    await using run = createRun({ createWebSocket })
    const read = () =>
      run(readBusinessSite({ owner: site.readonlyOwner, relayUrl: relay.url }))

    // The writer uploads in the background; poll until the relay has it.
    await expect.poll(read).toMatchObject({ ok: true, value: expectedRow })
    // Two reads at once, each on its own memory database and socket.
    expect(await Promise.all([read(), read()])).toMatchObject([
      { ok: true, value: expectedRow },
      { ok: true, value: expectedRow },
    ])
  }, 15_000)

  test("dates the row by its latest change, so a later save reads later", async () => {
    await using relay = await startRelay()
    await using site = await saveSite(relay.url)
    await using run = createRun({ createWebSocket })
    const read = async () => {
      const result = await run(
        readBusinessSite({ owner: site.readonlyOwner, relayUrl: relay.url })
      )
      return result.ok ? result.value : null
    }
    await expect.poll(read).toMatchObject({ slug: "bistro" })
    const first = await read()

    await site.save("bistro-lipa")
    await expect.poll(read).toMatchObject({ slug: "bistro-lipa" })
    const second = await read()

    expect(first?.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
    expect(
      second !== null && first !== null && second.updatedAt > first.updatedAt
    ).toBe(true)
  }, 15_000)

  test("answers null for an owner the relay holds nothing of", async () => {
    await using relay = await startRelay()
    await using run = createRun({ createWebSocket })
    const owner = deriveBusinessSiteOwner(createMasterKey())

    expect(
      await run(
        readBusinessSite({
          owner: createSharedReadonlyOwner(owner),
          relayUrl: relay.url,
        })
      )
    ).toEqual({ ok: true, value: null })
  })

  test("fails, never answering null, when the relay cannot be reached", async () => {
    await using run = createRun({ createWebSocket })
    const owner = deriveBusinessSiteOwner(createMasterKey())

    expect(
      await run(
        readBusinessSite({
          owner: createSharedReadonlyOwner(owner),
          relayUrl: RelayUrl.orThrow("ws://127.0.0.1:1/"),
        })
      )
    ).toMatchObject({ ok: false, error: { type: "BusinessSiteRelayError" } })
  })
})
