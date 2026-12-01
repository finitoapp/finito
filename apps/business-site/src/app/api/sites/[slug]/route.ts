import { answerSiteState, siteApiPreflight } from "../../../../server/site-api"
import { loadSiteDeps } from "../../../../server/site-deps"

interface SiteApiContext {
  readonly params: Promise<{ readonly slug: string }>
}

/** `GET <site url>/api`, rewritten here by the proxy. */
export const GET = async (request: Request, { params }: SiteApiContext) =>
  answerSiteState(request, (await params).slug, loadSiteDeps())

export const OPTIONS = (request: Request) =>
  siteApiPreflight(request, loadSiteDeps())
