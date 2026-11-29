import { registerSite, sitePreflight } from "../../../server/site-api"
import { loadSiteDeps } from "../../../server/site-deps"

export const POST = (request: Request) => registerSite(request, loadSiteDeps())

export const OPTIONS = (request: Request) =>
  sitePreflight(request, loadSiteDeps())
