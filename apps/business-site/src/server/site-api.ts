import {
  type BusinessSiteState,
  isStaleSiteContent,
  maxSiteContentBytes,
  type PairBusinessSiteAnswer,
  PairBusinessSiteRequestSchema,
  type PublishSiteContentAnswer,
  siteContentSchema,
} from "@payky/core/integrations/business-site/site-template-contract"
import {
  type SiteSlug,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
import { templates } from "../templates/templates"
import {
  bearerToken,
  createSiteSecret,
  matchesSecretHash,
  secretHash,
} from "./site-auth"
import type { SiteDeps } from "./site-deps"
import { answeredSiteUrl, sitePath } from "./site-host"
import type { SiteRecord, SiteStore } from "./site-store"

/*
 * The site API, `<site url>/api/*`, which the proxy rewrites to
 * `/api/sites/<slug>/*`: Finito pairs with one site and publishes to it.
 * Every endpoint names its site by the slug in its path, and takes a
 * request only for that slug's own pairing code or token.
 */

type SiteApiDeps = Pick<
  SiteDeps,
  "store" | "isProduction" | "revalidatePath" | "corsOrigins"
>

/** Not a contract answer: the request or the server failed. */
interface SiteApiFailure {
  readonly error:
    | "unauthorized"
    | "contentTooLarge"
    | "invalidContent"
    | "storeUnavailable"
}

/** CORS for the allowed origins only: the PWA. Finito's Android app needs none. */
const corsHeaders = (
  request: Request,
  { corsOrigins }: Pick<SiteDeps, "corsOrigins">
): Record<string, string> => {
  const origin = request.headers.get("origin")
  return origin !== null && corsOrigins.has(origin)
    ? { "access-control-allow-origin": origin, vary: "Origin" }
    : { vary: "Origin" }
}

/** Answers every endpoint's `OPTIONS`. */
export const siteApiPreflight = (
  request: Request,
  deps: Pick<SiteDeps, "corsOrigins">
): Response =>
  new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request, deps),
      "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
      "access-control-allow-headers": "authorization, content-type",
      "access-control-max-age": "86400",
    },
  })

const failures = {
  unauthorized: 401,
  contentTooLarge: 413,
  invalidContent: 422,
  storeUnavailable: 503,
} as const satisfies Record<SiteApiFailure["error"], number>

type SiteApiAnswer =
  | PairBusinessSiteAnswer
  | BusinessSiteState
  | PublishSiteContentAnswer
  | SiteApiFailure

const storeUnavailable = { error: "storeUnavailable" } as const

/** An endpoint's answer, or 503's when the store is unset or throws. */
const answerOf = async (
  { store }: Pick<SiteDeps, "store">,
  endpoint: (store: SiteStore) => Promise<SiteApiAnswer>
): Promise<SiteApiAnswer> => {
  if (store === null) return storeUnavailable
  try {
    return await endpoint(store)
  } catch (error) {
    console.error("The business site store failed.", error)
    return storeUnavailable
  }
}

/** Runs one endpoint and answers its body as JSON, never cached. */
const respond = async (
  request: Request,
  deps: SiteApiDeps,
  endpoint: (store: SiteStore) => Promise<SiteApiAnswer>
): Promise<Response> => {
  const body = await answerOf(deps, endpoint)
  return Response.json(body, {
    status: "error" in body ? failures[body.error] : 200,
    headers: { ...corsHeaders(request, deps), "cache-control": "no-store" },
  })
}

const unauthorized = { error: "unauthorized" } as const

/**
 * The site whose token the request bears: the slug's record, when its token
 * hash matches. A missing or revoked token, a slug that is none, or one no
 * site holds is null alike, and answers 401.
 */
const authenticate = async (
  request: Request,
  address: string,
  store: SiteStore
): Promise<{ readonly slug: SiteSlug; readonly site: SiteRecord } | null> => {
  const token = bearerToken(request)
  const slug = validateSiteSlug(address)
  if (token === null || !slug.ok) return null
  const site = await store.readSite(slug.value)
  if (
    site === null ||
    site.tokenHash === null ||
    !matchesSecretHash(token, site.tokenHash)
  )
    return null
  return { slug: slug.value, site }
}

const PairBodySchema = jsonCodec(PairBusinessSiteRequestSchema)

/**
 * `POST /<slug>/api/pair { code }`: trades the slug's pairing code for a
 * new site token. The code works once: it is deleted, and the token's hash
 * replaces the previous one, which revokes it. A wrong, used or expired
 * code, a slug no site holds and a site taken down all answer `invalid`.
 * The code is checked before the site's lock, so requests with a wrong one
 * queue no push behind them, and again under it, so it works once.
 */
export const pairSite = (
  request: Request,
  address: string,
  deps: SiteApiDeps
): Promise<Response> =>
  respond(request, deps, async (store) => {
    const invalid = { status: "invalid" } as const
    const body = z.safeDecode(PairBodySchema, await request.text())
    const slug = validateSiteSlug(address)
    if (!body.success || !slug.ok) return invalid
    const matchesCode = async () => {
      const codeHash = await store.readPairing(slug.value)
      return codeHash !== null && matchesSecretHash(body.data.code, codeHash)
    }
    if (!(await matchesCode())) return invalid

    return await store.withSiteLock(slug.value, async () => {
      const [codeMatches, site, blocked] = await Promise.all([
        matchesCode(),
        store.readSite(slug.value),
        store.isBlocked(slug.value),
      ])
      if (!codeMatches || site === null || blocked) return invalid

      const token = createSiteSecret()
      await store.writeSite(slug.value, {
        ...site,
        tokenHash: secretHash(token),
      })
      await store.deletePairing(slug.value)
      return {
        status: "paired",
        token,
        url: answeredSiteUrl(request, slug.value, deps.isProduction),
        manifest: templates[site.template].manifest,
      }
    })
  })

/** `GET /<slug>/api`: the site's status, manifest and the version it holds. */
export const answerSiteState = (
  request: Request,
  address: string,
  deps: SiteApiDeps
): Promise<Response> =>
  respond(request, deps, async (store) => {
    const authenticated = await authenticate(request, address, store)
    if (authenticated === null) return unauthorized
    const { slug, site } = authenticated
    const [blocked, content] = await Promise.all([
      store.isBlocked(slug),
      store.readContent(slug),
    ])
    return {
      status: blocked ? "blocked" : "active",
      url: answeredSiteUrl(request, slug, deps.isProduction),
      manifest: templates[site.template].manifest,
      contentVersion: content?.version ?? null,
    }
  })

/**
 * `PUT /<slug>/api/content`: stores a push the template's manifest takes
 * (`siteContentSchema`) unless it is older than the stored one in any part
 * (`isStaleSiteContent`: `stale`), and revalidates every page of the
 * template. Equal versions are taken, so two devices pushing the same synced
 * state both succeed; a site with no content takes any. A push above
 * `maxSiteContentBytes` is 413, one the manifest refuses 422, and a site
 * taken down takes none.
 */
export const publishContent = (
  request: Request,
  address: string,
  deps: SiteApiDeps
): Promise<Response> =>
  respond(request, deps, async (store) => {
    const authenticated = await authenticate(request, address, store)
    if (authenticated === null) return unauthorized
    const { slug, site } = authenticated
    const template = templates[site.template]

    const text = await request.text()
    if (Buffer.byteLength(text) > maxSiteContentBytes)
      return { error: "contentTooLarge" }
    const content = z.safeDecode(
      jsonCodec(siteContentSchema(template.manifest)),
      text
    )
    if (!content.success) return { error: "invalidContent" }
    if (await store.isBlocked(slug)) return { status: "blocked" }

    const manifestRevision = template.manifest.revision
    const saved = await store.withSiteLock(slug, async () => {
      const stored = await store.readContent(slug)
      if (
        stored !== null &&
        isStaleSiteContent(content.data.versions, stored.content.versions)
      )
        return false
      await store.writeContent(slug, content.data)
      return true
    })
    if (!saved) return { status: "stale", manifestRevision }
    for (const page of Object.keys(template.pages))
      deps.revalidatePath(sitePath(slug, page))
    return { status: "saved", manifestRevision }
  })
