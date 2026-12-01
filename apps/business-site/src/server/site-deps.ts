import { createRun, type Result } from "@evolu/common"
import type { FetchError } from "@payky/core/deps"
import {
  createProductLibraryDep,
  loadProductLibrary,
  type ProductLibrary,
  type ProductLibraryApiError,
  type ProductLibraryHttpError,
} from "@payky/core/integrations/product-library/product-library-client"
import { revalidatePath } from "next/cache"
import { loadHostEnv, loadSiteEnv } from "./site-env"
import {
  createMemoryStore,
  createSiteStore,
  createUpstashStore,
  type KeyValueStore,
  type SiteStore,
} from "./site-store"

/** What the pages and the APIs reach the outside through; tests pass fakes. */
export interface SiteDeps {
  /** Null in production without Upstash: whatever needs it answers 503 or throws. */
  readonly store: SiteStore | null
  /** Unset, the admin API refuses every request. */
  readonly adminToken: string | undefined
  /**
   * A production deployment: sites live at `siteUrl`. Elsewhere a site's
   * URL is on the host the request came to, so a dev or preview pairing
   * link points there.
   */
  readonly isProduction: boolean
  /**
   * The whole product library, which the menu's pictures are resolved
   * through (offer/0005); a failure only means no pictures.
   */
  readonly loadProductLibrary: () => Promise<
    Result<
      ProductLibrary,
      ProductLibraryHttpError | ProductLibraryApiError | FetchError
    >
  >
  /** The library's host, which picture URLs are built from. */
  readonly productLibraryBaseUrl: string
  readonly revalidatePath: (path: string) => void
  readonly corsOrigins: ReadonlySet<string>
}

/**
 * The one in-memory store of a `next dev` process without Upstash, on
 * `globalThis` so the pages and the route handlers, which Next may load as
 * separate module instances, share it.
 */
const devStore = (): KeyValueStore => {
  const holder = globalThis as typeof globalThis & {
    businessSiteDevStore?: KeyValueStore
  }
  holder.businessSiteDevStore ??= createMemoryStore().store
  return holder.businessSiteDevStore
}

/** The deps of one request, from the env of that request. */
export const loadSiteDeps = (): SiteDeps => {
  const env = loadSiteEnv()
  const isProduction = loadHostEnv().VERCEL_ENV === "production"
  const store =
    env.KV_REST_API_URL !== undefined && env.KV_REST_API_TOKEN !== undefined
      ? createUpstashStore({
          url: env.KV_REST_API_URL,
          token: env.KV_REST_API_TOKEN,
        })
      : isProduction
        ? null
        : devStore()
  return {
    store: store === null ? null : createSiteStore(store),
    adminToken: env.BUSINESS_SITE_ADMIN_TOKEN,
    isProduction,
    loadProductLibrary: async () => {
      await using run = createRun({
        fetch: globalThis.fetch,
        ...createProductLibraryDep({ baseUrl: env.PRODUCT_LIBRARY_BASE_URL }),
      })
      return await run(loadProductLibrary())
    },
    productLibraryBaseUrl: env.PRODUCT_LIBRARY_BASE_URL,
    revalidatePath: (path) => revalidatePath(path),
    corsOrigins: env.BUSINESS_SITE_CORS_ORIGINS,
  }
}
