/**
 * A local Evolu relay holding one sample digital receipt, for trying the
 * viewer without a cash register:
 *
 *   node --conditions=development apps/document-link/scripts/local-relay.ts
 *   VITE_DOCUMENT_LINK_RELAY_URLS=ws://127.0.0.1:4000/ bun run dev:document-link
 *
 * then open the printed link. The relay keeps everything in memory and
 * stops with the script. Node, not Bun: Bun has no `navigator.locks`, which
 * the relay takes.
 */
import {
  type CreateSqliteDriver,
  createRandom,
  createRun,
  createWebSocket,
  Port,
  RelayUrl,
} from "@evolu/common"
import { installPolyfills } from "@evolu/common/polyfills"
import {
  createNodeJsSqliteDriver,
  createRelay,
  createTimingSafeEqual,
} from "@evolu/nodejs"
import { createTestAppEvolu } from "@payky/core/evolu/client"
import { publishDocumentLink } from "@payky/core/modules/document-link/document-link-actions"
import { setupRunWithEvoluDeps } from "@payky/core/runtime/node-evolu"
import {
  testDocumentContent,
  testDocumentId,
} from "@payky/core/testing/tax-documents"

installPolyfills()

const port = 4000
const viewerOrigin = "http://localhost:5173"

const relayRun = createRun({
  createSqliteDriver: ((name) =>
    createNodeJsSqliteDriver(name, {
      mode: "memory",
    })) satisfies CreateSqliteDriver,
  random: createRandom(),
  timingSafeEqual: createTimingSafeEqual(),
})
await relayRun.ok(
  createRelay({ port: Port.orThrow(port), isOwnerWithinQuota: () => true })
)
const relayUrl = RelayUrl.orThrow(`ws://127.0.0.1:${port}/`)

// The cash register: publishes the sample receipt and forgets it.
{
  await using env = await setupRunWithEvoluDeps("memory", { createWebSocket })
  await using evolu = await env.run.ok(createTestAppEvolu())
  await using run = env.run.create({ evolu, syncState: env.run.deps.syncState })
  const url = await run.orThrow(
    publishDocumentLink({
      document: {
        id: testDocumentId("2027-A-000042"),
        content: testDocumentContent(),
        eet: { type: "none" },
      },
      viewerOrigin: "http://localhost:5173",
      relayUrls: [relayUrl],
    })
  )
  console.info(`Relay: ${relayUrl}`)
  console.info(`Receipt: ${viewerOrigin}/${new URL(url).hash}`)
}
