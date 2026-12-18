import { createServer, type Socket } from "node:net"
import {
  type CreateSqliteDriver,
  createRandom,
  createRun,
  createWebSocket,
  kyselySql,
  ownerIdToOwnerIdBytes,
  Port,
  RelayUrl,
  type SharedOwner,
  testAppOwner,
} from "@evolu/common"
import {
  createNodeJsSqliteDriver,
  createRelay,
  createTimingSafeEqual,
} from "@evolu/nodejs"
import { describe, expect, test } from "vitest"
import { createTestAppEvolu } from "../../evolu/client.ts"
import { createQuery } from "../../evolu/schema.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import {
  testDocumentContent,
  testDocumentId,
} from "../../testing/tax-documents.ts"
import type { IssuedDocument } from "../tax-document/tax-document-utils.ts"
import { createDocumentLinkViewerEvolu } from "./document-link.ts"
import {
  publishDocumentLink,
  readDocumentLink,
} from "./document-link-actions.ts"
import { deriveDocumentLinkOwner } from "./document-link-owner.ts"
import {
  documentLinkContent,
  documentLinkOrigins,
  parseDocumentLinkFragment,
} from "./document-link-utils.ts"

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

/**
 * A relay that accepts connections and never answers, as one behind a
 * network that drops its packets.
 */
const startSilentRelay = async () => {
  const sockets = new Set<Socket>()
  const server = createServer((socket) => {
    sockets.add(socket)
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string")
    throw new Error("silent relay has no port")
  return {
    url: RelayUrl.orThrow(`ws://127.0.0.1:${address.port}/`),
    [Symbol.asyncDispose]: async () => {
      for (const socket of sockets) socket.destroy()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}

/** Relays no one listens on: their connections are refused. */
const downRelay = RelayUrl.orThrow("ws://127.0.0.1:1/")
const otherDownRelay = RelayUrl.orThrow("ws://127.0.0.1:2/")

const document = {
  id: testDocumentId("K7QM-2027-000042"),
  content: testDocumentContent(),
  eet: { type: "none" },
} satisfies Pick<IssuedDocument, "id" | "content" | "eet">

/** The cash register: an app Evolu on real sockets, on a device of its own. */
const openRegister = async () => {
  await using stack = new AsyncDisposableStack()
  const env = stack.use(
    await setupRunWithEvoluDeps("memory", { createWebSocket })
  )
  const evolu = stack.use(await env.run.ok(createTestAppEvolu()))
  const run = stack.use(
    env.run.create({ evolu, syncState: env.run.deps.syncState })
  )
  const owner = deriveDocumentLinkOwner(evolu.appOwner, document.id)
  const ownerIdBytes = ownerIdToOwnerIdBytes(owner.id)
  /** What the register's database holds of the link owner: rows and history. */
  const localCopy = async () => ({
    rows: await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom("documentLink")
          .select("id")
          .where("ownerId", "=", owner.id)
      )
    ),
    history: await evolu.loadQuery(
      createQuery((db) =>
        db
          .selectFrom(
            kyselySql<{
              table: string
            }>`(select "table" from "evolu_history" where "ownerId" = ${ownerIdBytes})`.as(
              "history"
            )
          )
          .selectAll()
      )
    ),
  })
  const disposables = stack.move()
  return {
    owner,
    localCopy,
    publish: (relayUrls: ReadonlyArray<RelayUrl>, timeoutMs?: number) =>
      run(
        publishDocumentLink({
          document,
          viewerOrigin: documentLinkOrigins.edge,
          relayUrls,
          timeoutMs,
        })
      ),
    [Symbol.asyncDispose]: () => disposables.disposeAsync(),
  }
}

/** The viewer: a fresh in-memory Evolu for every read, on a device of its own. */
const openViewer = async () => {
  await using stack = new AsyncDisposableStack()
  const env = stack.use(
    await setupRunWithEvoluDeps("memory", { createWebSocket })
  )
  const disposables = stack.move()
  return {
    read: async (
      owner: SharedOwner,
      relayUrls: ReadonlyArray<RelayUrl>,
      timeoutMs?: number
    ) => {
      await using documentLinkEvolu = await env.run.ok(
        createDocumentLinkViewerEvolu()
      )
      await using run = env.run.create({
        documentLinkEvolu,
        syncState: env.run.deps.syncState,
      })
      return await run(readDocumentLink({ owner, relayUrls, timeoutMs }))
    },
    [Symbol.asyncDispose]: () => disposables.disposeAsync(),
  }
}

const published = { ok: true, value: documentLinkContent(document) }
const notFound = { ok: false, error: { type: "DocumentLinkNotFound" } }
const unreachable = { ok: false, error: { type: "DocumentLinkUnreachable" } }
const nothingLocal = { rows: [], history: [] }

describe("publishDocumentLink", () => {
  test("publishes the receipt to both relays and keeps no local copy of it", async () => {
    await using first = await startRelay()
    await using second = await startRelay()
    await using register = await openRegister()
    await using viewer = await openViewer()

    const url = await register.publish([first.url, second.url])

    expect(url.ok).toBe(true)
    if (!url.ok) return
    const owner = parseDocumentLinkFragment(new URL(url.value).hash)
    expect(owner).toEqual({ ok: true, value: register.owner })
    expect(await register.localCopy()).toEqual(nothingLocal)
    // One relay confirmed it before the publish answered; the other has
    // its upload too.
    await expect
      .poll(async () => {
        const [a, b] = [
          await viewer.read(register.owner, [first.url]),
          await viewer.read(register.owner, [second.url]),
        ]
        return a.ok && b.ok
      })
      .toBe(true)
    expect(await viewer.read(register.owner, [first.url])).toEqual(published)
    expect(await viewer.read(register.owner, [second.url])).toEqual(published)
  }, 30_000)

  test("succeeds through one relay while the other is down, and keeps no local copy", async () => {
    await using relay = await startRelay()
    await using register = await openRegister()
    await using viewer = await openViewer()

    expect((await register.publish([downRelay, relay.url])).ok).toBe(true)

    expect(await register.localCopy()).toEqual(nothingLocal)
    expect(await viewer.read(register.owner, [relay.url])).toEqual(published)
  }, 30_000)

  test("fails as DocumentLinkNotPublished when no relay confirms, and keeps no local copy", async () => {
    await using register = await openRegister()

    expect(await register.publish([downRelay, otherDownRelay], 1_000)).toEqual({
      ok: false,
      error: { type: "DocumentLinkNotPublished" },
    })
    expect(await register.localCopy()).toEqual(nothingLocal)
  }, 30_000)

  test("publishing again gives the same link, on the viewer it names, and the same receipt", async () => {
    await using relay = await startRelay()
    await using register = await openRegister()
    await using viewer = await openViewer()

    const firstUrl = await register.publish([relay.url])
    const secondUrl = await register.publish([relay.url])

    expect(firstUrl.ok && firstUrl.value).toMatch(
      /^https:\/\/edge\.uctenka\.finito\.fit\/#1/u
    )
    expect(secondUrl).toEqual(firstUrl)
    expect(await register.localCopy()).toEqual(nothingLocal)
    expect(await viewer.read(register.owner, [relay.url])).toEqual(published)
  }, 30_000)
})

describe("readDocumentLink", () => {
  test("finds the receipt through the one relay that holds it", async () => {
    await using empty = await startRelay()
    await using holding = await startRelay()
    await using register = await openRegister()
    await using viewer = await openViewer()
    expect((await register.publish([holding.url])).ok).toBe(true)

    expect(await viewer.read(register.owner, [empty.url, holding.url])).toEqual(
      published
    )
  }, 30_000)

  test("finds the receipt without waiting for a relay that stays silent", async () => {
    await using silent = await startSilentRelay()
    await using holding = await startRelay()
    await using register = await openRegister()
    await using viewer = await openViewer()
    expect((await register.publish([holding.url])).ok).toBe(true)

    expect(
      await viewer.read(register.owner, [silent.url, holding.url], 60_000)
    ).toEqual(published)
  }, 30_000)

  test("answers DocumentLinkNotFound only when every relay answered without it", async () => {
    await using first = await startRelay()
    await using second = await startRelay()
    await using viewer = await openViewer()
    const owner = deriveDocumentLinkOwner(testAppOwner, document.id)

    expect(await viewer.read(owner, [first.url, second.url])).toEqual(notFound)
  }, 30_000)

  test("answers DocumentLinkUnreachable when no relay had it and some relay could not be reached", async () => {
    await using empty = await startRelay()
    await using silent = await startSilentRelay()
    await using viewer = await openViewer()
    const owner = deriveDocumentLinkOwner(testAppOwner, document.id)

    expect(await viewer.read(owner, [downRelay])).toEqual(unreachable)
    expect(await viewer.read(owner, [empty.url, downRelay])).toEqual(
      unreachable
    )
    expect(await viewer.read(owner, [empty.url, silent.url], 1_000)).toEqual(
      unreachable
    )
  }, 30_000)
})
