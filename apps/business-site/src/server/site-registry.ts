import {
  createRun,
  DateIso,
  type OwnerId,
  type SharedReadonlyOwner,
} from "@evolu/common"
import { type FetchDep, fetchAndValidateJson } from "@payky/core/deps"
import { defineError } from "@payky/core/error"
import { SiteOwnerSchema } from "@payky/core/integrations/business-site/business-site-contract"
import {
  type SiteSlug,
  SiteSlugSchema,
} from "@payky/core/modules/business-site/business-site-types"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"

/** The key-value commands the registry needs: Upstash Redis in production. */
export interface RegistryStore {
  readonly get: (key: string) => Promise<string | null>
  /**
   * `SET key value NX`, with `PX expireMs` when given: true when the key was
   * free and now holds the value.
   */
  readonly setIfAbsent: (
    key: string,
    value: string,
    expireMs?: number
  ) => Promise<boolean>
  readonly set: (key: string, value: string) => Promise<void>
  readonly delete: (key: string) => Promise<void>
}

export type ClaimSiteResult =
  | {
      readonly status: "registered"
      /**
       * The slug the owner holds now: the one claimed, or the one a later
       * claim already holds when this one was read from an older row.
       */
      readonly slug: SiteSlug
      /** The slug the owner held until now, released by this claim. */
      readonly previousSlug: SiteSlug | null
    }
  | { readonly status: "taken" }

/**
 * The site registry, the server-side map from slug to readonly owner and the
 * whole list of sites that exist. Only an owner's own registration adds to it.
 */
export interface SiteRegistry {
  /** Who holds `site:<slug>`, served or not: a held slug cannot be claimed. */
  readonly findOwner: (slug: SiteSlug) => Promise<SharedReadonlyOwner | null>
  /**
   * The owner whose site the address serves: `site:<slug>` names it, its
   * `owner:` pointer names the slug back, and no takedown blocks it. The
   * registry decides the address, the owner's row only the content.
   */
  readonly findServedOwner: (
    slug: SiteSlug
  ) => Promise<SharedReadonlyOwner | null>
  /**
   * Claims `slug` for `owner`, read from the owner's row as of `updatedAt`.
   * `null` when the registry is read-only, as the env JSON map is.
   */
  readonly claim:
    | ((claim: {
        readonly owner: SharedReadonlyOwner
        readonly slug: SiteSlug
        readonly updatedAt: DateIso
      }) => Promise<ClaimSiteResult>)
    | null
}

const StoredOwnerSchema = jsonCodec(SiteOwnerSchema)
/**
 * `owner:<ownerId>`: the owner's slug and the row time it was claimed from,
 * a canonical `DateIso`, so comparing the strings compares the times.
 */
const StoredPointerSchema = jsonCodec(
  z.object({
    slug: SiteSlugSchema,
    // `z.custom`, not `standardSchemaToZod`, whose transform cannot encode.
    updatedAt: z.custom<DateIso>((value) => DateIso.is(value)),
  })
)
const siteKey = (slug: string) => `site:${slug}`
const ownerKey = (ownerId: OwnerId) => `owner:${ownerId}`
const blockedKey = (ownerId: OwnerId) => `blocked:${ownerId}`
const lockKey = (ownerId: OwnerId) => `lock:${ownerId}`

/**
 * How long an owner's lock lives: longer than the claim it guards, at most
 * seven commands of `upstashTimeoutMs` each, so it only frees the owner of a
 * function that died holding it.
 */
const lockExpireMs = 30_000
/** How long a claim waits for another claim of the same owner. */
const lockWaitMs = 5_000
const lockPollMs = 50

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * The registry over a key-value store. Per site:
 *
 * - `site:<slug>` → `{ ownerId, encryptionKey }`,
 * - `owner:<ownerId>` → `{ slug, updatedAt }`,
 *
 * and per taken-down owner `blocked:<ownerId>`. The caller reads the slug
 * from the owner's own data, which only the holder of its write key can
 * write: that is the whole proof of the claim.
 */
export const createStoreSiteRegistry = (store: RegistryStore): SiteRegistry => {
  const findOwner = async (slug: string) => {
    const stored = await store.get(siteKey(slug))
    if (stored === null) return null
    const owner = z.safeDecode(StoredOwnerSchema, stored)
    if (!owner.success)
      throw new Error(`The site registry holds no valid owner for ${slug}.`)
    return owner.data
  }

  const findPointer = async (ownerId: OwnerId) => {
    const stored = await store.get(ownerKey(ownerId))
    if (stored === null) return null
    const pointer = z.safeDecode(StoredPointerSchema, stored)
    if (!pointer.success)
      throw new Error(`The site registry holds no valid slug for ${ownerId}.`)
    return pointer.data
  }

  const isBlocked = async (ownerId: OwnerId) =>
    (await store.get(blockedKey(ownerId))) !== null

  /**
   * Runs one claim at a time per owner, across function instances: its
   * steps read and write several keys, and two claims of one owner (two
   * devices, a retry) must not interleave them.
   */
  const withOwnerLock = async <T>(
    ownerId: OwnerId,
    critical: () => Promise<T>
  ): Promise<T> => {
    const key = lockKey(ownerId)
    // ponytail: a polled `SET NX PX` lock, not Redlock: one Redis, and a
    // claim of one owner is rarely contended.
    for (let waited = 0; ; waited += lockPollMs) {
      if (await store.setIfAbsent(key, "1", lockExpireMs)) break
      if (waited >= lockWaitMs)
        throw new Error(`The site registry is busy for ${ownerId}.`)
      await pause(lockPollMs)
    }
    try {
      return await critical()
    } finally {
      await store.delete(key)
    }
  }

  return {
    findOwner,
    findServedOwner: async (slug) => {
      const owner = await findOwner(slug)
      if (owner === null) return null
      const [pointer, blocked] = await Promise.all([
        findPointer(owner.id),
        isBlocked(owner.id),
      ])
      return pointer?.slug === slug && !blocked ? owner : null
    },
    claim: ({ owner, slug, updatedAt }) =>
      withOwnerLock(owner.id, async (): Promise<ClaimSiteResult> => {
        // A takedown sticks: the owner can claim no slug again.
        if (await isBlocked(owner.id)) return { status: "taken" }

        // Claims are ordered by the row they were read from: one read before
        // a slug change that lands after it answers the newer slug, which
        // the caller sees as not synced yet and asks again.
        const pointer = await findPointer(owner.id)
        if (pointer !== null && updatedAt < pointer.updatedAt)
          return {
            status: "registered",
            slug: pointer.slug,
            previousSlug: null,
          }

        // First come, first served: `SET NX` claims a free slug atomically
        // across owners; a held one is taken unless it is the owner's own,
        // which makes registering again idempotent.
        const claimed = await store.setIfAbsent(
          siteKey(slug),
          z.encode(StoredOwnerSchema, owner)
        )
        if (!claimed && (await findOwner(slug))?.id !== owner.id)
          return { status: "taken" }

        // One site per owner: a new slug releases the one it held, if that
        // still points at it (a takedown may have handed it to someone
        // else). Releasing before the pointer moves leaves a retry that
        // heals a function dying in between.
        const previousSlug =
          pointer === null || pointer.slug === slug ? null : pointer.slug
        if (
          previousSlug !== null &&
          (await findOwner(previousSlug))?.id === owner.id
        )
          await store.delete(siteKey(previousSlug))
        await store.set(
          ownerKey(owner.id),
          z.encode(StoredPointerSchema, { slug, updatedAt })
        )
        return { status: "registered", slug, previousSlug }
      }),
  }
}

/** The env JSON map: a fixed registry for the first test, read-only. */
export const createJsonSiteRegistry = (
  owners: Readonly<Record<string, SharedReadonlyOwner>>
): SiteRegistry => {
  const bySlug: ReadonlyMap<string, SharedReadonlyOwner> = new Map(
    Object.entries(owners)
  )
  const findOwner = async (slug: string) => bySlug.get(slug) ?? null
  // The map is the whole registry: each slug's owner is served there, and a
  // takedown is an edit of the map.
  return { findOwner, findServedOwner: findOwner, claim: null }
}

const createUpstashError = defineError("UpstashError")<{
  readonly command: string
  readonly status: number
  readonly responseBody: string
  readonly cause?: unknown
}>()
export type UpstashError = ReturnType<typeof createUpstashError>

/** One command's answer must come back in less, or the command fails. */
const upstashTimeoutMs = 4_000

/** Upstash Redis's REST API: one command per request, as a JSON array. */
export const createUpstashStore = ({
  url,
  token,
}: {
  readonly url: string
  readonly token: string
}): RegistryStore => {
  /**
   * Runs one command and validates its `{ result }`. A failure is no answer
   * the registry can give, so it throws, the typed error as its cause.
   */
  const command = async <T>(
    result: z.ZodType<T>,
    ...args: ReadonlyArray<string>
  ): Promise<T> => {
    const name = args[0] ?? ""
    await using run = createRun<FetchDep>({
      // Read at each call, where a test stubs it.
      fetch: (input, init) => fetch(input, init),
    })
    const answer = await run(
      fetchAndValidateJson({
        url,
        init: {
          method: "POST",
          headers: { authorization: `Bearer ${token}` },
          body: JSON.stringify(args),
        },
        timeoutMs: upstashTimeoutMs,
        schema: z.object({ result }),
        onHttpError: (info) => createUpstashError({ command: name, ...info }),
        onResponseError: (info) =>
          createUpstashError({ command: name, ...info }),
      })
    )
    if (!answer.ok)
      throw new Error(`Upstash ${name} failed.`, { cause: answer.error })
    return answer.value.result
  }

  const ok = z.literal("OK")
  return {
    get: (key) => command(z.string().nullable(), "GET", key),
    setIfAbsent: async (key, value, expireMs) =>
      (await command(
        ok.nullable(),
        "SET",
        key,
        value,
        "NX",
        ...(expireMs === undefined ? [] : ["PX", String(expireMs)])
      )) === "OK",
    set: async (key, value) => {
      await command(ok, "SET", key, value)
    },
    delete: async (key) => {
      await command(z.number(), "DEL", key)
    },
  }
}
