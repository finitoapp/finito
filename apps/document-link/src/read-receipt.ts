import { RelayUrl, type SharedOwner } from "@evolu/common"
import { createEvoluDeps, createRun } from "@evolu/web"
import { createDocumentLinkViewerEvolu } from "@payky/core/modules/document-link/document-link"
import { readDocumentLink } from "@payky/core/modules/document-link/document-link-actions"
import { appEnv } from "./core/app-env.ts"

/**
 * Rejects when Evolu cannot start in this tab: a browser without
 * SharedWorker (Chrome on Android) runs Evolu in one tab only, and another
 * tab already has it. Evolu would otherwise `alert` in English.
 */
const sharedWorkerUnsupported = Promise.withResolvers<never>()
// The read races it; a page that never reads must not report it unhandled.
sharedWorkerUnsupported.promise.catch(() => {})

/** The page's one set of Evolu deps, made on the first read. */
let run: ReturnType<typeof createWebRun> | null = null

const createWebRun = () =>
  createRun(
    createEvoluDeps({
      onSharedWorkerUnsupported: () =>
        sharedWorkerUnsupported.reject(
          new Error("Evolu runs in another tab of this browser")
        ),
    })
  )

const relayUrls = appEnv.VITE_DOCUMENT_LINK_RELAY_URLS?.map((url) =>
  RelayUrl.orThrow(url)
)

/**
 * Reads the receipt `owner` names, in a fresh in-memory Evolu that is gone
 * once the read answers (document-link/0004).
 */
export const readReceipt = async (owner: SharedOwner) => {
  run ??= createWebRun()
  const pageRun = run
  const read = async () => {
    await using documentLinkEvolu = await pageRun.ok(
      createDocumentLinkViewerEvolu()
    )
    await using readRun = pageRun.create({
      documentLinkEvolu,
      syncState: pageRun.deps.syncState,
    })
    return await readRun(readDocumentLink({ owner, relayUrls }))
  }
  return await Promise.race([read(), sharedWorkerUnsupported.promise])
}
