import {
  createRun,
  createWebSocket,
  type Result,
  type SharedReadonlyOwner,
} from "@evolu/common"
import type { FetchError } from "@payky/core/deps"
import {
  createProductLibraryDep,
  loadProductLibrary,
  type ProductLibrary,
  type ProductLibraryApiError,
  type ProductLibraryHttpError,
} from "@payky/core/integrations/product-library/product-library-client"
import {
  type BusinessSiteRead,
  type OfferRows,
  type ReadBusinessSiteError,
  readBusinessSite,
  readOffers,
} from "@payky/core/runtime/business-site-reader"
import { revalidatePath } from "next/cache"
import { loadSiteEnv } from "./site-env"
import {
  createJsonSiteRegistry,
  createStoreSiteRegistry,
  createUpstashStore,
  type SiteRegistry,
} from "./site-registry"

/** What the page and the API reach the outside through; tests pass fakes. */
export interface SiteDeps {
  readonly registry: SiteRegistry
  readonly readSite: (
    owner: SharedReadonlyOwner
  ) => Promise<Result<BusinessSiteRead | null, ReadBusinessSiteError>>
  /** The offers of the offer owner a site row links (`decodeLinkedOfferOwner`). */
  readonly readOffers: (
    owner: SharedReadonlyOwner
  ) => Promise<Result<OfferRows, ReadBusinessSiteError>>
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
 * The deps of one request, from the env of that request. Upstash when its
 * credentials are set, else the read-only JSON map (empty when unset).
 */
export const loadSiteDeps = (): SiteDeps => {
  const env = loadSiteEnv()
  return {
    registry:
      env.KV_REST_API_URL !== undefined && env.KV_REST_API_TOKEN !== undefined
        ? createStoreSiteRegistry(
            createUpstashStore({
              url: env.KV_REST_API_URL,
              token: env.KV_REST_API_TOKEN,
            })
          )
        : createJsonSiteRegistry(env.BUSINESS_SITE_REGISTRY_JSON ?? {}),
    readSite: async (owner) => {
      await using run = createRun({ createWebSocket })
      return await run(
        readBusinessSite({ owner, relayUrl: env.BUSINESS_SITE_EVOLU_RELAY })
      )
    },
    readOffers: async (owner) => {
      await using run = createRun({ createWebSocket })
      return await run(
        readOffers({ owner, relayUrl: env.BUSINESS_SITE_EVOLU_RELAY })
      )
    },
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
