import { DateIso } from "@evolu/common"
import {
  type CreateBusinessSiteAnswer,
  CreateBusinessSiteRequestSchema,
} from "@payky/core/integrations/business-site/site-admin-contract"
import { validateSiteSlug } from "@payky/core/modules/business-site/business-site-types"
import { jsonCodec } from "@payky/core/zod-utils"
import { z } from "zod"
import { SiteTemplateNameSchema } from "../templates/site-template"
import { createSiteSecret, isAdminRequest, secretHash } from "./site-auth"
import type { SiteDeps } from "./site-deps"
import { answeredSiteUrl } from "./site-host"

/*
 * The admin API (`/api/admin/*`): the project's admin creates sites with
 * curl and the admin token. It answers no CORS preflight, and shares no
 * handler or credential with the site API (`site-api.ts`).
 */

/** Not a contract answer: the request or the server failed. */
interface AdminApiFailure {
  readonly error: "unauthorized" | "storeUnavailable"
}

const answer = (
  body: CreateBusinessSiteAnswer | AdminApiFailure,
  status = 200
): Response =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } })

const CreateSiteBodySchema = jsonCodec(CreateBusinessSiteRequestSchema)

/**
 * `POST /api/admin/sites { slug, template }`: claims the slug with
 * `SET NX` and mints the site's first pairing code, which only the answer's
 * `pairingUrl` carries, in its fragment. A malformed body, slug or an
 * unknown template is `invalid`, a reserved slug `reserved`, a slug a site
 * holds `taken`.
 */
export const createSite = async (
  request: Request,
  deps: Pick<SiteDeps, "store" | "adminToken" | "isProduction">
): Promise<Response> => {
  if (!isAdminRequest(request, deps.adminToken))
    return answer({ error: "unauthorized" }, 401)
  const { store } = deps
  if (store === null) return answer({ error: "storeUnavailable" }, 503)

  const body = z.safeDecode(CreateSiteBodySchema, await request.text())
  if (!body.success) return answer({ status: "invalid" })
  const slug = validateSiteSlug(body.data.slug)
  if (!slug.ok) return answer({ status: slug.error })
  const template = SiteTemplateNameSchema.safeParse(body.data.template)
  if (!template.success) return answer({ status: "invalid" })

  try {
    const created = await store.createSite(slug.value, {
      template: template.data,
      tokenHash: null,
      createdAt: DateIso.orThrow(new Date().toISOString()),
    })
    if (!created) return answer({ status: "taken" })
    // A failure here leaves a site without a pairing code, which the admin
    // makes by hand, as for a lost one.
    const code = createSiteSecret()
    await store.writePairing(slug.value, secretHash(code))
    const url = answeredSiteUrl(request, slug.value, deps.isProduction)
    return answer({ status: "created", url, pairingUrl: `${url}#pair=${code}` })
  } catch (error) {
    console.error("The business site store failed.", error)
    return answer({ error: "storeUnavailable" }, 503)
  }
}
