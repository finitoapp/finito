import { createSite } from "../../../../server/admin-api"
import { loadSiteDeps } from "../../../../server/site-deps"

/** `POST /api/admin/sites`: the admin creates a site (`createSite`). */
export const POST = (request: Request) => createSite(request, loadSiteDeps())
