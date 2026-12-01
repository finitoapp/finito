import { pairSite, siteApiPreflight } from "../../../../../server/site-api"
import { loadSiteDeps } from "../../../../../server/site-deps"

interface SiteApiContext {
  readonly params: Promise<{ readonly slug: string }>
}

/** `POST <site url>/api/pair`, rewritten here by the proxy. */
export const POST = async (request: Request, { params }: SiteApiContext) =>
  pairSite(request, (await params).slug, loadSiteDeps())

export const OPTIONS = (request: Request) =>
  siteApiPreflight(request, loadSiteDeps())
