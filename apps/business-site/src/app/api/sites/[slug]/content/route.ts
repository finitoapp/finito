import {
  publishContent,
  siteApiPreflight,
} from "../../../../../server/site-api"
import { loadSiteDeps } from "../../../../../server/site-deps"

interface SiteApiContext {
  readonly params: Promise<{ readonly slug: string }>
}

/** `PUT <site url>/api/content`, rewritten here by the proxy. */
export const PUT = async (request: Request, { params }: SiteApiContext) =>
  publishContent(request, (await params).slug, loadSiteDeps())

export const OPTIONS = (request: Request) =>
  siteApiPreflight(request, loadSiteDeps())
