import {
  createOwnerWebSocketTransport,
  createQueryBuilder,
  err,
  type Millis,
  type Name,
  ok,
  type RelayUrl,
  type SharedOwner,
  sqliteTrue,
  type Task,
} from "@evolu/common"
import type {
  RelaySyncState,
  SyncState,
  SyncStateDep,
} from "@evolu/common/local-first"
import { z } from "zod"
import { defineError } from "../../error.ts"
import { findOwnerRelays } from "../../evolu/initial-sync-state.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type { IssuedDocument } from "../tax-document/tax-document-utils.ts"
import {
  type DocumentLinkEvolu,
  DocumentLinkSchema,
  documentLinkRowId,
} from "./document-link.ts"
import {
  deriveDocumentLinkOwner,
  deriveDocumentLinkOwnerSecret,
} from "./document-link-owner.ts"
import { documentLinkRelayUrls } from "./document-link-relays.ts"
import type { DocumentLinkContent } from "./document-link-types.ts"
import {
  DocumentLinkContentJson,
  documentLinkContent,
  documentLinkUrl,
} from "./document-link-utils.ts"

/** How long a publish waits for a relay to confirm the receipt (document-link/0003). */
export const documentLinkPublishTimeoutMs = 15_000

/**
 * How long the viewer waits for the relays to answer before it tells the
 * customer it could not reach them (document-link/0006).
 */
export const documentLinkReadTimeoutMs = 20_000

/**
 * Resolves true once `isDone` holds for the latest sync state, or false at
 * the timeout or the run's abort.
 */
const waitForSyncState = (
  { syncState }: SyncStateDep,
  isDone: (state: SyncState | null) => boolean,
  timeoutMs: number,
  signal: AbortSignal
): Promise<boolean> =>
  new Promise((resolve) => {
    const finish = (done: boolean) => {
      clearTimeout(timer)
      unsubscribe()
      signal.removeEventListener("abort", abort)
      resolve(done)
    }
    const abort = () => finish(false)
    const check = () => {
      if (isDone(syncState.get())) finish(true)
    }
    const timer = setTimeout(abort, timeoutMs)
    const unsubscribe = syncState.subscribe(check)
    signal.addEventListener("abort", abort, { once: true })
    check()
  })

/**
 * A relay route completed a round that started after `since`. A route is
 * `Complete` only with nothing outstanding on it: no request unanswered, no
 * replicated write queued, no failure since it last settled (Evolu's
 * "Synchronization completion"). A write queued before `since` therefore
 * completes the route only once the relay has answered its upload.
 */
const isCompleteSince = (relay: RelaySyncState, since: Millis): boolean =>
  relay.route.type === "Complete" && relay.route.completeAt >= since

/**
 * The relay's connection or round failed after `since`. A connection keeps
 * its last error while it is down, which can be an earlier read's.
 */
const hasFailedSince = (
  { transport, route }: RelaySyncState,
  since: Millis
): boolean =>
  (route.type === "Pending" &&
    route.failure !== null &&
    route.failure.at >= since) ||
  (transport.connection.type === "Disconnected" &&
    transport.connection.error !== null &&
    transport.connection.error.at >= since)

const ownerRelays = (
  state: SyncState | null,
  name: Name,
  ownerId: SharedOwner["id"]
): ReadonlyArray<RelaySyncState> => findOwnerRelays(state, name, ownerId) ?? []

const createDocumentLinkNotPublishedError = defineError(
  "DocumentLinkNotPublished"
)()
export type DocumentLinkNotPublishedError = ReturnType<
  typeof createDocumentLinkNotPublishedError
>

/**
 * Publishes a document's digital receipt and answers its link
 * (document-link/0003): the receipt's row goes under the document's link
 * owner, synced through one transport per relay, and the publish succeeds
 * once any one relay confirms it, `DocumentLinkNotPublished` when none does
 * within the timeout. Either way the owner's local rows and history are
 * deleted at the end, so nothing of the receipt stays on the device; a relay
 * that had not confirmed by then gets it from the next publish. The owner
 * and the content follow from the document alone, so a publish can be
 * repeated from any device of the account and gives the same link.
 *
 * Two publishes of one document at once would end each other's sync (the
 * deletion ends every registration of the owner); the caller lets one run.
 */
export const publishDocumentLink =
  ({
    document,
    viewerOrigin,
    relayUrls = documentLinkRelayUrls,
    timeoutMs = documentLinkPublishTimeoutMs,
  }: {
    readonly document: Pick<IssuedDocument, "id" | "content" | "eet">
    /** The viewer the link opens in, the build's (`documentLinkOrigins`). */
    readonly viewerOrigin: string
    /** Tests point it at local relays. */
    readonly relayUrls?: ReadonlyArray<RelayUrl>
    readonly timeoutMs?: number
  }): Task<string, DocumentLinkNotPublishedError, EvoluDep & SyncStateDep> =>
  async (run) => {
    const { evolu } = run.deps
    const secret = deriveDocumentLinkOwnerSecret(evolu.appOwner, document.id)
    const owner = deriveDocumentLinkOwner(evolu.appOwner, document.id)
    const [first, ...rest] = relayUrls.map((url) =>
      createOwnerWebSocketTransport({ url, ownerId: owner.id })
    )
    if (first === undefined) return err(createDocumentLinkNotPublishedError())

    let unuse = (): void => undefined
    try {
      // Written before the owner syncs, so every round its relays complete
      // after `writtenAt` reconciles the write (`isCompleteSince`); a round
      // between the timestamp and the write's queueing cannot count.
      await runMutationWithCompletion((options) =>
        evolu.upsert(
          "documentLink",
          {
            id: documentLinkRowId,
            content: z.encode(
              DocumentLinkContentJson,
              documentLinkContent(document)
            ),
          },
          { ...options, owner }
        )
      )
      const writtenAt = run.deps.time.now()
      unuse = evolu.useOwner(owner, [first, ...rest])
      const confirmed = await waitForSyncState(
        run.deps,
        (state) =>
          ownerRelays(state, evolu.name, owner.id).some((relay) =>
            isCompleteSince(relay, writtenAt)
          ),
        timeoutMs,
        run.signal
      )
      return confirmed
        ? ok(documentLinkUrl(secret, viewerOrigin))
        : err(createDocumentLinkNotPublishedError())
    } finally {
      unuse()
      const deleted = await evolu.deleteOwner(owner)
      if (!deleted.ok)
        run.deps.console.error("documentLink: local copy not deleted", deleted)
    }
  }

const createDocumentLinkQuery = createQueryBuilder(DocumentLinkSchema)

const documentLinkContentQuery = (ownerId: SharedOwner["id"]) =>
  createDocumentLinkQuery((db) =>
    db
      .selectFrom("documentLink")
      .select("content")
      .where("ownerId", "=", ownerId)
      .where("id", "=", documentLinkRowId)
      .where("isDeleted", "is not", sqliteTrue)
      .limit(1)
  )

const createDocumentLinkNotFoundError = defineError("DocumentLinkNotFound")()
export type DocumentLinkNotFoundError = ReturnType<
  typeof createDocumentLinkNotFoundError
>

const createDocumentLinkUnreadableError = defineError(
  "DocumentLinkUnreadable"
)()
const createDocumentLinkUnreachableError = defineError(
  "DocumentLinkUnreachable"
)()
/**
 * No relay had the receipt, but some relay did not answer: its connection
 * failed or it stayed silent until the timeout, so the receipt may be there.
 */
export type DocumentLinkUnreachableError = ReturnType<
  typeof createDocumentLinkUnreachableError
>

/** A receipt is there but this viewer cannot read its content. */
export type DocumentLinkUnreadableError = ReturnType<
  typeof createDocumentLinkUnreadableError
>

export interface DocumentLinkEvoluDep {
  /** The viewer's in-memory Evolu, `createDocumentLinkViewerEvolu`. */
  readonly documentLinkEvolu: DocumentLinkEvolu
}

/**
 * Reads a digital receipt as the viewer does (document-link/0006): through
 * every relay of `relayUrls` at once, answering the receipt as soon as one
 * relay's round brings it. Without it, `DocumentLinkNotFound` once every
 * relay's round completed, `DocumentLinkUnreachable` once every relay
 * completed or failed and some failed, or at the timeout. A receipt read
 * from one relay may be uploaded to another before the read ends.
 */
export const readDocumentLink =
  ({
    owner,
    relayUrls = documentLinkRelayUrls,
    timeoutMs = documentLinkReadTimeoutMs,
  }: {
    readonly owner: SharedOwner
    /** Tests point it at local relays. */
    readonly relayUrls?: ReadonlyArray<RelayUrl>
    readonly timeoutMs?: number
  }): Task<
    DocumentLinkContent,
    | DocumentLinkNotFoundError
    | DocumentLinkUnreachableError
    | DocumentLinkUnreadableError,
    DocumentLinkEvoluDep & SyncStateDep
  > =>
  async (run) => {
    const { documentLinkEvolu: evolu } = run.deps
    const startedAt = run.deps.time.now()
    const relaysOf = (state: SyncState | null) =>
      ownerRelays(state, evolu.name, owner.id).filter((relay) =>
        relayUrls.some((url) => url === relay.transport.label)
      )
    const isComplete = (relay: RelaySyncState) =>
      isCompleteSince(relay, startedAt)
    // Relays whose round completed after the start, each checked for the
    // receipt once: a relay whose round brought nothing new adds nothing.
    const answered = new Set<string>()
    const hasNewAnswer = (state: SyncState | null) =>
      relaysOf(state).some(
        (relay) => isComplete(relay) && !answered.has(relay.transport.label)
      )
    const isSettled = (state: SyncState | null) => {
      const relays = relaysOf(state)
      return (
        relays.length === relayUrls.length &&
        relays.every(
          (relay) => isComplete(relay) || hasFailedSince(relay, startedAt)
        )
      )
    }

    const [first, ...rest] = relayUrls.map((url) =>
      createOwnerWebSocketTransport({ url, ownerId: owner.id })
    )
    if (first === undefined) return err(createDocumentLinkNotFoundError())
    const unuse = evolu.useOwner(owner, [first, ...rest])
    try {
      for (;;) {
        const changed = await waitForSyncState(
          run.deps,
          (state) => hasNewAnswer(state) || isSettled(state),
          startedAt + timeoutMs - run.deps.time.now(),
          run.signal
        )
        const state = run.deps.syncState.get()
        if (hasNewAnswer(state)) {
          for (const relay of relaysOf(state))
            if (isComplete(relay)) answered.add(relay.transport.label)
          const [row] = await evolu.loadQuery(
            documentLinkContentQuery(owner.id)
          )
          if (row?.content !== null && row?.content !== undefined) {
            const content = z.safeDecode(DocumentLinkContentJson, row.content)
            return content.success
              ? ok(content.data)
              : err(createDocumentLinkUnreadableError())
          }
        }
        if (!changed || isSettled(state)) break
      }
    } finally {
      unuse()
    }
    return err(
      answered.size === relayUrls.length
        ? createDocumentLinkNotFoundError()
        : createDocumentLinkUnreachableError()
    )
  }
