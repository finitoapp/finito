import {
  answerSlugAvailability,
  sitePreflight,
} from "../../../../server/site-api"
import { loadSiteDeps } from "../../../../server/site-deps"

export const GET = async (
  request: Request,
  { params }: { readonly params: Promise<{ readonly slug: string }> }
) => answerSlugAvailability(request, (await params).slug, loadSiteDeps())

export const OPTIONS = (request: Request) =>
  sitePreflight(request, loadSiteDeps())
