import { createRun, DateIso } from "@evolu/common"
import { type FetchDep, fetchAndValidateJson } from "@payky/core/deps"
import { defineError } from "@payky/core/error"
import {
  type SiteContent,
  SiteContentSchema,
} from "@payky/core/integrations/business-site/site-template-contract"
import type { SiteSlug } from "@payky/core/modules/business-site/business-site-types"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
import { SiteTemplateNameSchema } from "../templates/site-template"

/** The key-value commands the sites need: Upstash Redis in production. */
export interface KeyValueStore {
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
  /** `SET key value`, with `PX expireMs` when given. */
  readonly set: (key: string, value: string, expireMs?: number) => Promise<void>
  readonly delete: (key: string) => Promise<void>
}

// `z.custom`, not `standardSchemaToZod`, whose transform cannot encode.
const DateIsoSchema = z.custom<DateIso>((value) => DateIso.is(value))

/** `bs:site:<slug>`: the site the admin created, and its one token's hash. */
const SiteRecordSchema = z.object({
  template: SiteTemplateNameSchema,
  /** SHA-256 hex of the site token; null until the site is paired. */
  tokenHash: z.string().nullable(),
  createdAt: DateIsoSchema,
})
export type SiteRecord = z.output<typeof SiteRecordSchema>
const SiteRecordJson = jsonCodec(SiteRecordSchema)

/**
 * `bs:content:<slug>`: the last accepted push. `version` is the content's
 * own, a canonical `DateIso`, so comparing the strings compares the times.
 */
const StoredContentSchema = z.object({
  version: DateIsoSchema,
  content: SiteContentSchema,
})
export type StoredContent = z.output<typeof StoredContentSchema>
const StoredContentJson = jsonCodec(StoredContentSchema)

const keys = {
  site: (slug: SiteSlug) => `bs:site:${slug}`,
  pairing: (slug: SiteSlug) => `bs:pairing:${slug}`,
  content: (slug: SiteSlug) => `bs:content:${slug}`,
  blocked: (slug: SiteSlug) => `bs:blocked:${slug}`,
  lock: (slug: SiteSlug) => `bs:lock:${slug}`,
}

/** How long a pairing code lives: a week to hand the link over. */
const pairingExpireMs = 7 * 24 * 60 * 60 * 1000

/**
 * How long a site's lock lives: longer than the few commands it guards,
 * each of `upstashTimeoutMs` at most, so it only frees the site of a
 * function that died holding it.
 */
const lockExpireMs = 30_000
/** How long a write waits for another write of the same site. */
const lockWaitMs = 5_000
const lockPollMs = 50

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Every site in one store, kept apart by key, each key naming its slug
 * (`bs:site:`, `bs:pairing:`, `bs:content:`, `bs:blocked:`, `bs:lock:`). A
 * value that does not decode is no answer the site can give, so it throws,
 * as a store that cannot be reached does.
 */
export const createSiteStore = (store: KeyValueStore) => {
  const read = async <T>(
    codec: z.ZodType<T, string>,
    key: string
  ): Promise<T | null> => {
    const stored = await store.get(key)
    if (stored === null) return null
    const decoded = z.safeDecode(codec, stored)
    if (!decoded.success) throw new Error(`The store holds no valid ${key}.`)
    return decoded.data
  }

  return {
    readSite: (slug: SiteSlug) => read(SiteRecordJson, keys.site(slug)),
    /** Claims the slug with `SET NX`: false when a site already holds it. */
    createSite: (slug: SiteSlug, site: SiteRecord) =>
      store.setIfAbsent(keys.site(slug), z.encode(SiteRecordJson, site)),
    writeSite: (slug: SiteSlug, site: SiteRecord) =>
      store.set(keys.site(slug), z.encode(SiteRecordJson, site)),

    /** The pairing code's SHA-256 hex, while it has not expired or been used. */
    readPairing: (slug: SiteSlug) => store.get(keys.pairing(slug)),
    writePairing: (slug: SiteSlug, codeHash: string) =>
      store.set(keys.pairing(slug), codeHash, pairingExpireMs),
    deletePairing: (slug: SiteSlug) => store.delete(keys.pairing(slug)),

    /** A takedown, set by hand: `SET bs:blocked:<slug> 1`. */
    isBlocked: async (slug: SiteSlug) =>
      (await store.get(keys.blocked(slug))) !== null,

    readContent: (slug: SiteSlug) =>
      read(StoredContentJson, keys.content(slug)),
    writeContent: (slug: SiteSlug, content: SiteContent) =>
      store.set(
        keys.content(slug),
        // Not `z.encode`: the opening hours' ids are parsed by a transform,
        // which cannot encode. `content` was just decoded with this shape.
        JSON.stringify({
          version: content.version,
          content,
        } satisfies StoredContent)
      ),

    /**
     * Runs one write at a time per site, across function instances: a pair
     * or a publish reads and writes several keys, and two of one site (two
     * devices, a retry) must not interleave them.
     */
    withSiteLock: async <T>(
      slug: SiteSlug,
      critical: () => Promise<T>
    ): Promise<T> => {
      const key = keys.lock(slug)
      // ponytail: a polled `SET NX PX` lock, not Redlock: one Redis, and a
      // write of one site is rarely contended.
      for (let waited = 0; ; waited += lockPollMs) {
        if (await store.setIfAbsent(key, "1", lockExpireMs)) break
        if (waited >= lockWaitMs)
          throw new Error(`The business site ${slug} is busy.`)
        await pause(lockPollMs)
      }
      try {
        return await critical()
      } finally {
        await store.delete(key)
      }
    },
  }
}
export type SiteStore = ReturnType<typeof createSiteStore>

/**
 * A store in memory, for `next dev` without Upstash and for tests, with
 * what it holds for their assertions. Each command yields first, as a
 * request to Redis would, so two writes started together interleave.
 */
export const createMemoryStore = () => {
  const entries = new Map<string, string>()
  /** Epoch ms each expiring key lives until. */
  const expiries = new Map<string, number>()
  const yieldFirst = () => new Promise<void>((resolve) => setTimeout(resolve))
  const put = (key: string, value: string, expireMs?: number) => {
    entries.set(key, value)
    if (expireMs === undefined) expiries.delete(key)
    else expiries.set(key, Date.now() + expireMs)
  }
  const live = (key: string) => {
    const expiry = expiries.get(key)
    if (expiry !== undefined && expiry <= Date.now()) {
      entries.delete(key)
      expiries.delete(key)
    }
    return entries.get(key) ?? null
  }
  const store: KeyValueStore = {
    get: async (key) => {
      await yieldFirst()
      return live(key)
    },
    setIfAbsent: async (key, value, expireMs) => {
      await yieldFirst()
      if (live(key) !== null) return false
      put(key, value, expireMs)
      return true
    },
    set: async (key, value, expireMs) => {
      await yieldFirst()
      put(key, value, expireMs)
    },
    delete: async (key) => {
      await yieldFirst()
      entries.delete(key)
      expiries.delete(key)
    },
  }
  return { store, entries }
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
}): KeyValueStore => {
  /**
   * Runs one command and validates its `{ result }`. A failure is no answer
   * the site can give, so it throws, the typed error as its cause.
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

  const expiry = (expireMs: number | undefined) =>
    expireMs === undefined ? [] : ["PX", String(expireMs)]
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
        ...expiry(expireMs)
      )) === "OK",
    set: async (key, value, expireMs) => {
      await command(ok, "SET", key, value, ...expiry(expireMs))
    },
    delete: async (key) => {
      await command(z.number(), "DEL", key)
    },
  }
}
