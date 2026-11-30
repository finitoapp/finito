import {
  type RegisterBusinessSiteAnswer,
  SiteOwnerSchema,
  type SiteSlugAvailability,
} from "@payky/core/integrations/business-site/business-site-contract"
import { validateSiteSlug } from "@payky/core/modules/business-site/business-site-types"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
import type { SiteDeps } from "./site-deps"
import { siteMenuPath, sitePath, siteUrl } from "./site-host"

/** Not a contract answer: the site itself cannot serve the request now. */
interface SiteApiFailure {
  readonly error: "relayUnavailable" | "registryReadOnly"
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

const jsonResponse = (
  request: Request,
  deps: Pick<SiteDeps, "corsOrigins">,
  body: RegisterBusinessSiteAnswer | SiteSlugAvailability | SiteApiFailure,
  status = 200
): Response =>
  Response.json(body, {
    status,
    headers: { ...corsHeaders(request, deps), "cache-control": "no-store" },
  })

export const sitePreflight = (
  request: Request,
  deps: Pick<SiteDeps, "corsOrigins">
): Response =>
  new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(request, deps),
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "86400",
    },
  })

const OwnerBodySchema = jsonCodec(SiteOwnerSchema)

/**
 * `POST /api/sites`: serve the business site of the owner whose readonly
 * half the body carries. The slug comes from the owner's data on the relay,
 * never from the request, so only the holder of the write key can claim one.
 * A relay that cannot be read answers 503, not a contract answer. A claim
 * read from an older row than one already registered answers the newer slug,
 * which Finito takes for a save the relay has not got yet, and a taken-down
 * owner's answer is `taken`.
 */
export const registerSite = async (
  request: Request,
  deps: SiteDeps
): Promise<Response> => {
  const answer = (body: RegisterBusinessSiteAnswer) =>
    jsonResponse(request, deps, body)
  const fail = (error: SiteApiFailure["error"]) =>
    jsonResponse(request, deps, { error }, 503)

  const owner = z.safeDecode(OwnerBodySchema, await request.text())
  if (!owner.success) return answer({ status: "invalid" })
  const { claim } = deps.registry
  if (claim === null) return fail("registryReadOnly")

  const read = await deps.readSite(owner.data)
  if (!read.ok)
    // A history the key does not decrypt, or a malformed row, is the caller's.
    return read.error.type === "BusinessSiteDataError"
      ? answer({ status: "invalid" })
      : fail("relayUnavailable")
  if (read.value === null) return answer({ status: "notSynced" })

  // The row holds any well-formed slug; a reserved one is refused here, so
  // a reserved list that grows names what it refuses.
  const slug = validateSiteSlug(read.value.slug)
  if (!slug.ok)
    return slug.error === "reserved"
      ? answer({ status: "reserved", slug: read.value.slug })
      : answer({ status: "invalid" })

  const claimed = await claim({
    owner: owner.data,
    slug: slug.value,
    updatedAt: read.value.updatedAt,
  })
  if (claimed.status === "taken")
    return answer({ status: "taken", slug: slug.value })
  // A visit before the claim cached a 404, and the old address its pages.
  // `revalidatePath` takes each page's route, the proxy's rewrite target,
  // not the public `/<slug>`.
  for (const slug of [claimed.slug, claimed.previousSlug])
    if (slug !== null) {
      deps.revalidatePath(sitePath(slug))
      deps.revalidatePath(siteMenuPath(slug))
    }
  return answer({
    status: "registered",
    slug: claimed.slug,
    url: siteUrl(claimed.slug),
  })
}

/** `GET /api/sites/<slug>`: whether a slug can be claimed. */
export const answerSlugAvailability = async (
  request: Request,
  slug: string,
  deps: SiteDeps
): Promise<Response> => {
  const valid = validateSiteSlug(slug)
  const status: SiteSlugAvailability["status"] = !valid.ok
    ? valid.error
    : (await deps.registry.findOwner(valid.value)) === null
      ? "available"
      : "taken"
  return jsonResponse(request, deps, { status })
}
