import {
  type CreateSqliteDriver,
  createOwnerSecret,
  createRandom,
  createRandomBytes,
  createRun,
  createSharedOwner,
  createSharedReadonlyOwner,
  createWebSocket,
  Port,
  RelayUrl,
  sqliteTrue,
  testAppOwner,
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
import {
  NonEmptyString255,
  NonNegativeInteger,
} from "../modules/shared/schema.ts"
import {
  type OwnerRow,
  readBusinessSite,
  readOwnerRows,
} from "./business-site-reader.ts"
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
  const owner = deriveBusinessSiteOwner(evolu.appOwner)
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
    const owner = deriveBusinessSiteOwner(testAppOwner)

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
    const owner = deriveBusinessSiteOwner(testAppOwner)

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

describe("readOwnerRows", () => {
  test("folds every row of the named tables, last writer wins per column", async () => {
    await using relay = await startRelay()
    await using env = await setupRunWithEvoluDeps("memory", { createWebSocket })
    await using evolu = await env.run.ok(createTestAppEvolu())
    const owner = createSharedOwner(
      createOwnerSecret({ randomBytes: createRandomBytes() })
    )
    using _sync = {
      [Symbol.dispose]: evolu.useOwner(
        owner,
        businessSiteTransports(owner.id, relay.url)
      ),
    }
    const insertTable = (name: string, code: string) =>
      evolu.insert(
        "table",
        {
          name: NonEmptyString255(name),
          code: NonEmptyString255(code),
          sortOrder: NonNegativeInteger(0),
        },
        { owner }
      ).id

    await using run = createRun({ createWebSocket })
    const read = async (readonlyOwner = createSharedReadonlyOwner(owner)) =>
      await run(
        readOwnerRows({
          owner: readonlyOwner,
          tables: ["table", "item"],
          relayUrl: relay.url,
        })
      )
    /** The rows by id, once the relay holds `expected` (the writer uploads in the background). */
    const readRows = async (expected: object) => {
      const rows = async () => {
        const result = await read()
        if (!result.ok) return result
        expect(result.value.item).toEqual([])
        return Object.fromEntries(
          result.value.table.map((row) => [row.id, row])
        )
      }
      await expect.poll(rows).toMatchObject(expected)
      return (await rows()) as Record<string, OwnerRow>
    }

    const window = insertTable("Okno", "1")
    const door = insertTable("Dveře", "2")
    const bar = insertTable("Bar", "3")
    const first = await readRows({
      [window]: { isDeleted: false },
      [door]: { isDeleted: false },
      [bar]: { isDeleted: false },
    })

    // Later changes: one column overwritten, one row deleted.
    evolu.update(
      "table",
      { id: window, name: NonEmptyString255("U okna") },
      { owner }
    )
    evolu.update("table", { id: bar, isDeleted: sqliteTrue }, { owner })
    const rows = await readRows({ [bar]: { isDeleted: true } })

    expect(rows).toEqual({
      [window]: {
        id: window,
        columns: { name: "U okna", code: "1", sortOrder: 0 },
        isDeleted: false,
        updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/u),
      },
      [door]: {
        id: door,
        columns: { name: "Dveře", code: "2", sortOrder: 0 },
        isDeleted: false,
        updatedAt: first[door]?.updatedAt,
      },
      [bar]: {
        id: bar,
        columns: { name: "Bar", code: "3", sortOrder: 0 },
        isDeleted: true,
        updatedAt: expect.any(String),
      },
    })
    // A row is dated by its latest change.
    expect(
      (rows[window]?.updatedAt ?? "") > (first[window]?.updatedAt ?? "")
    ).toBe(true)

    // The owner's id with another owner's key: the history does not decrypt.
    const stranger = createSharedReadonlyOwner(
      createSharedOwner(createOwnerSecret({ randomBytes: createRandomBytes() }))
    )
    expect(
      await read({
        ...createSharedReadonlyOwner(owner),
        encryptionKey: stranger.encryptionKey,
      })
    ).toMatchObject({ ok: false, error: { type: "BusinessSiteDataError" } })
  }, 15_000)
})
