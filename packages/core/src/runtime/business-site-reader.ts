import {
  assert,
  type CreateWebSocketDep,
  createOwnerWebSocketTransport,
  createSqlite,
  createXChaCha20Poly1305,
  type DateIso,
  err,
  type Id,
  Name,
  type OwnerId,
  type OwnerWriteKey,
  ok,
  ownerWriteKeyLength,
  type PositiveDuration,
  type RelayUrl,
  type Result,
  type SharedReadonlyOwner,
  type Sqlite,
  type Task,
  type TimeoutError,
  timeout,
  type WebSocket,
} from "@evolu/common"
import {
  applyProtocolMessageAsClient,
  createBaseSqliteStorage,
  createBaseSqliteStorageTables,
  createProtocolMessageForSync,
  decryptAndDecodeDbChange,
  type EncryptedCrdtMessage,
  orderTimestamp,
  protocolVersion,
  type Storage,
  type StorageDep,
  timestampToDateIso,
  timestampToTimestampBytes,
} from "@evolu/common/local-first"
import { createNodeJsSqliteDriver } from "@evolu/nodejs"
import { z } from "zod"
import { defineError } from "../error.ts"
import {
  type BusinessSiteRow,
  businessSite,
} from "../modules/business-site/business-site.ts"
import { businessSiteRelayUrl } from "../modules/business-site/business-site-owner.ts"
import { businessSiteId } from "../modules/business-site/business-site-types.ts"
import {
  type OfferLineRow,
  type OfferRow,
  type OfferSectionRow,
  offer,
  offerLine,
  offerSection,
} from "../modules/offer/offer.ts"
import { standardSchemaToZod } from "../zod-utils.ts"

const createBusinessSiteRelayError = defineError("BusinessSiteRelayError")<{
  /** A WebSocket error, a close event or an Evolu protocol error. */
  readonly cause: unknown
}>()
/** The relay could not be reached, closed the connection, or refused the read. */
export type BusinessSiteRelayError = ReturnType<
  typeof createBusinessSiteRelayError
>

const createBusinessSiteDataError = defineError("BusinessSiteDataError")<{
  readonly cause: unknown
}>()
/** The owner's history does not decrypt with the key, or holds no valid row. */
export type BusinessSiteDataError = ReturnType<
  typeof createBusinessSiteDataError
>

export type ReadBusinessSiteError =
  | BusinessSiteRelayError
  | BusinessSiteDataError
  | TimeoutError

// ponytail: Evolu (8.27–8.30) reconciles a client only with a write key ("TODO:
// Allow to sync SharedReadonlyOwner" in `applyProtocolMessageAsClient`), and
// its shared worker syncs no readonly owner at all. The reader reconciles with
// a placeholder key and drops it from every request it sends: a relay needs
// none for a request without changes, and a reader that only stores what the
// relay sent has none to send. Use `evolu.useOwner(readonlyOwner)` once Evolu
// syncs readonly owners.
const placeholderWriteKey = new Uint8Array(ownerWriteKeyLength) as OwnerWriteKey
/** The request header's write key flag: after the version, owner id and type. */
const writeKeyFlagOffset = 1 + 16 + 1

const withoutWriteKey = (request: Uint8Array): Uint8Array => {
  assert(
    protocolVersion === 1 && request[writeKeyFlagOffset] === 1,
    "Unexpected Evolu protocol request header"
  )
  const keyEnd = writeKeyFlagOffset + 1 + ownerWriteKeyLength
  const stripped = new Uint8Array(request.length - ownerWriteKeyLength)
  stripped.set(request.subarray(0, writeKeyFlagOffset))
  stripped[writeKeyFlagOffset] = 0
  stripped.set(request.subarray(keyEnd), writeKeyFlagOffset + 1)
  return stripped
}

/** Encrypted messages kept in memory, their timestamps in Evolu's skiplist. */
const createReaderStorage = (
  base: ReturnType<typeof createBaseSqliteStorage>,
  sqlite: Sqlite
) => {
  const messages: Array<EncryptedCrdtMessage> = []
  const storage: Storage = {
    ...base,
    writeMessages: (ownerIdBytes, received) => () => {
      sqlite.transaction(() => {
        for (const message of received)
          if (
            base.insertTimestamp(
              ownerIdBytes,
              timestampToTimestampBytes(message.timestamp)
            )
          )
            messages.push(message)
      })
      return ok()
    },
    // Asked for only to send a change the relay lacks, which a reader never has.
    readDbChange: () => {
      throw new Error("A business site reader sends no changes.")
    },
  }
  return { storage, messages }
}

/** Downloads every message of the owner until the relay has nothing more. */
const syncOwnerHistory =
  (
    ownerId: OwnerId,
    relayUrl: RelayUrl
  ): Task<void, BusinessSiteRelayError, CreateWebSocketDep & StorageDep> =>
  async (run) => {
    const settled =
      Promise.withResolvers<Result<void, BusinessSiteRelayError>>()
    const fail = (cause: unknown) =>
      settled.resolve(err(createBusinessSiteRelayError({ cause })))
    // A timeout aborts the read; the socket is closed on the way out.
    using _abort = run.onAbort(settled.reject)
    let socket: WebSocket | null = null
    const send = (message: Uint8Array) => {
      const sent = socket?.send(message)
      if (sent?.ok === false) fail(sent.error)
    }
    // One message at a time, in order; the relay answers each request once.
    let queue = Promise.resolve()

    const apply = async (message: Uint8Array) => {
      const result = await run(
        applyProtocolMessageAsClient(message, {
          writeKey: placeholderWriteKey,
        })
      )
      if (!result.ok) return fail(result.error)
      switch (result.value.type) {
        case "Converged":
          return settled.resolve(ok())
        case "Response":
          return send(withoutWriteKey(result.value.message))
        case "Failed":
          return fail(result.value)
        case "Broadcast":
        case "Readonly":
          return
      }
    }

    await using opened = await run.ok(
      run.deps.createWebSocket(
        createOwnerWebSocketTransport({ url: relayUrl, ownerId }).url,
        {
          binaryType: "arraybuffer",
          onOpen: () => send(createProtocolMessageForSync(run.deps)(ownerId)),
          // Empty text frames are the relay's heartbeat.
          onMessage: (data) => {
            if (!(data instanceof ArrayBuffer)) return
            queue = queue
              .then(() => apply(new Uint8Array(data)))
              .catch(settled.reject)
          },
          onError: fail,
          onClose: fail,
          shouldRetryOnClose: () => false,
        }
      )
    )
    socket = opened
    return await settled.promise
  }

/**
 * One row of an owner's table as its history says, folded the way Evolu
 * applies it.
 */
export interface OwnerRow {
  readonly id: Id
  /**
   * Each column a change of the row set, at its latest value: last writer
   * wins per column, in timestamp order. A column no change set is absent.
   */
  readonly columns: Readonly<Record<string, unknown>>
  /** The delete flag the latest change that set one set; false if none did. */
  readonly isDeleted: boolean
  /**
   * When the row last changed, its creation included: Evolu's `updatedAt`
   * as of the latest change, so a later change always reads later.
   */
  readonly updatedAt: DateIso
}

/** Each table read, with all its rows, deleted ones too, by first change. */
export type OwnerRows<Table extends string> = Readonly<
  Record<Table, ReadonlyArray<OwnerRow>>
>

/** Where and how long a read of an owner's history goes. */
export interface ReadOwnerOptions {
  readonly owner: SharedReadonlyOwner
  readonly relayUrl?: RelayUrl
  readonly timeoutAfter?: PositiveDuration
}

const foldOwnerRows = <Table extends string>(
  history: ReadonlyArray<EncryptedCrdtMessage>,
  owner: SharedReadonlyOwner,
  tables: ReadonlyArray<Table>
): Result<OwnerRows<Table>, BusinessSiteDataError> => {
  const decrypt = decryptAndDecodeDbChange({
    xChaCha20Poly1305: createXChaCha20Poly1305(),
  })
  const folded = new Map<string, Map<Id, OwnerRow>>(
    tables.map((table) => [table, new Map()])
  )
  for (const message of history.toSorted((a, b) =>
    orderTimestamp(a.timestamp, b.timestamp)
  )) {
    const change = decrypt(message, owner.encryptionKey)
    if (!change.ok)
      return err(createBusinessSiteDataError({ cause: change.error }))
    const { table, id, values, isDelete } = change.value
    const rows = folded.get(table)
    if (rows === undefined) continue
    const row = rows.get(id)
    rows.set(id, {
      id,
      columns: { ...row?.columns, ...values },
      isDeleted: isDelete ?? row?.isDeleted ?? false,
      updatedAt: timestampToDateIso(message.timestamp),
    })
  }
  return ok(
    Object.fromEntries(
      tables.map((table) => [table, [...(folded.get(table)?.values() ?? [])]])
    ) as Record<Table, Array<OwnerRow>>
  )
}

/**
 * Reads the named tables of an owner through its readonly half, on Node: an
 * in-memory copy of the owner's history from the relay, synced once and
 * folded into rows. A relay that cannot be read, or not within
 * `timeoutAfter`, is an error, and so is a history the key does not decrypt;
 * an owner the relay holds nothing of reads as empty tables, which a
 * completed sync proves. Each read has its own memory database and socket,
 * so reads run side by side.
 */
export const readOwnerRows =
  <Table extends string>({
    owner,
    tables,
    relayUrl = businessSiteRelayUrl,
    timeoutAfter = "15s",
  }: ReadOwnerOptions & {
    readonly tables: ReadonlyArray<Table>
  }): Task<OwnerRows<Table>, ReadBusinessSiteError, CreateWebSocketDep> =>
  async (run) => {
    await using sqliteRun = run.create({
      createSqliteDriver: createNodeJsSqliteDriver,
    })
    await using sqlite = await sqliteRun.ok(
      createSqlite(Name.orThrow("BusinessSiteReader"), { mode: "memory" })
    )
    createBaseSqliteStorageTables({ sqlite })
    const { storage, messages } = createReaderStorage(
      createBaseSqliteStorage({ sqlite, random: run.deps.random }),
      sqlite
    )

    await using syncRun = run.create({
      createWebSocket: run.deps.createWebSocket,
      storage,
    })
    const synced = await syncRun(
      timeout(syncOwnerHistory(owner.id, relayUrl), timeoutAfter)
    )
    if (!synced.ok) return synced

    return foldOwnerRows(messages, owner, tables)
  }

const BusinessSiteRowSchema = z.object({
  ...businessSite,
  published: standardSchemaToZod(businessSite.published),
})

/** The row as the reader returns it, with the time of its latest change. */
export interface BusinessSiteRead extends BusinessSiteRow {
  /**
   * When the row last changed, its creation included (`OwnerRow`). The site
   * registry orders an owner's claims by it.
   */
  readonly updatedAt: DateIso
}

const nullableColumns = {
  name: null,
  description: null,
  address: null,
  phone: null,
  email: null,
  openingHours: null,
  offerOwner: null,
} as const satisfies Partial<Record<keyof BusinessSiteRow, null>>

/**
 * Reads a business site through its owner's readonly half (`readOwnerRows`):
 * its `businessSite` row, or `null` when the relay holds no row of the owner
 * or the row is deleted. A row that is no valid business site is a
 * `BusinessSiteDataError`.
 */
export const readBusinessSite =
  (
    options: ReadOwnerOptions
  ): Task<BusinessSiteRead | null, ReadBusinessSiteError, CreateWebSocketDep> =>
  async (run) => {
    const read = await run(
      readOwnerRows({ ...options, tables: ["businessSite"] })
    )
    if (!read.ok) return read
    const row = read.value.businessSite.find(({ id }) => id === businessSiteId)
    if (row === undefined || row.isDeleted) return ok(null)

    const site = BusinessSiteRowSchema.safeParse({
      ...nullableColumns,
      ...row.columns,
      id: businessSiteId,
    })
    return site.success
      ? ok({ ...site.data, updatedAt: row.updatedAt })
      : err(createBusinessSiteDataError({ cause: site.error }))
  }

const OfferRowsSchema = z.object({
  offers: z.array(z.object(offer)),
  sections: z.array(z.object(offerSection)),
  lines: z.array(z.object(offerLine)),
})

/** An offer owner's rows that are not deleted, as `toPublicOffers` takes them. */
export interface OfferRows {
  readonly offers: ReadonlyArray<OfferRow>
  readonly sections: ReadonlyArray<OfferSectionRow>
  readonly lines: ReadonlyArray<OfferLineRow>
}

/** A table's rows that are not deleted, with the nullable columns never set as `null`. */
const liveRows = (
  rows: ReadonlyArray<OwnerRow>,
  nullColumns: Readonly<Record<string, null>>
) =>
  rows
    .filter(({ isDeleted }) => !isDeleted)
    .map(({ id, columns }) => ({ ...nullColumns, ...columns, id }))

/**
 * The offer rows of an offer owner's folded tables (`readOwnerRows`) that
 * are not deleted, a nullable column no change set read as `null`, so a row
 * written before the column existed still parses (a line's
 * `libraryProductId`, offer/0005). A row that is no valid row of its table
 * is a `BusinessSiteDataError`.
 */
export const toOfferRows = (
  tables: OwnerRows<"offer" | "offerSection" | "offerLine">
): Result<OfferRows, BusinessSiteDataError> => {
  const rows = OfferRowsSchema.safeParse({
    offers: liveRows(tables.offer, {
      validFrom: null,
      validTo: null,
    } satisfies Partial<Record<keyof OfferRow, null>>),
    sections: liveRows(tables.offerSection, {}),
    lines: liveRows(tables.offerLine, {
      catalogItemId: null,
      description: null,
      availability: null,
      libraryProductId: null,
    } satisfies Partial<Record<keyof OfferLineRow, null>>),
  })
  return rows.success
    ? ok(rows.data)
    : err(createBusinessSiteDataError({ cause: rows.error }))
}

/**
 * Reads the offers of an offer owner through its readonly half
 * (`readOwnerRows`): every row of `offer`, `offerSection` and `offerLine`
 * that is not deleted, drafts and the children of a deleted parent included,
 * which `toPublicOffers` leaves out (`toOfferRows`).
 */
export const readOffers =
  (
    options: ReadOwnerOptions
  ): Task<OfferRows, ReadBusinessSiteError, CreateWebSocketDep> =>
  async (run) => {
    const read = await run(
      readOwnerRows({
        ...options,
        tables: ["offer", "offerSection", "offerLine"],
      })
    )
    return read.ok ? toOfferRows(read.value) : read
  }
